import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { slaEngine } from "@/services/sla-engine.service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * POST /api/tickets/claim
 * Assign a ticket to a support team member
 *
 * Body:
 * - ticket_id: Ticket ID to assign
 * - user_id: User ID of the support team member to assign the ticket to
 * - assigned_by: (optional) User ID of the admin assigning the ticket
 * - assigned_by_email: (optional) Email of the admin assigning the ticket
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { ticket_id, user_id, assigned_by, assigned_by_email } = body;

    if (!ticket_id || !user_id) {
      return NextResponse.json(
        { error: "ticket_id and user_id are required" },
        { status: 400 }
      );
    }

    // Get ticket to check current status and team assignment
    const { data: ticket, error: ticketError } = await supabase
      .from("ticket_details")
      .select("*")
      .eq("id", ticket_id)
      .single();

    if (ticketError || !ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    // Get assignee user info
    const { data: assigneeUser, error: assigneeError } = await supabase
      .from("users")
      .select("user_id, team_id, role, full_name, email")
      .eq("user_id", user_id)
      .single();

    if (assigneeError || !assigneeUser) {
      return NextResponse.json(
        { error: "Assignee user not found" },
        { status: 404 }
      );
    }

    // Verify assignee is a support team member (support employee or team-specific admin)
    const assigneeTeamId = assigneeUser.team_id;
    if (!assigneeTeamId) {
      return NextResponse.json(
        { error: "Assignee must be a team member (support employee or team admin)" },
        { status: 400 }
      );
    }

    // Verify ticket belongs to assignee's team
    const ticketTeamId = ticket._groups_assign_id;
    if (ticketTeamId && ticketTeamId !== assigneeTeamId) {
      return NextResponse.json(
        { error: "Ticket must belong to the assignee's team" },
        { status: 403 }
      );
    }

    // If assigned by admin, verify admin has permission
    if (assigned_by) {
      const { data: adminUser, error: adminError } = await supabase
        .from("users")
        .select("user_id, team_id, role, user_id as user_id_field")
        .or(`user_id.eq.${assigned_by},email.eq.${assigned_by_email}`)
        .single();

      if (!adminError && adminUser) {
        // Get admin's effective team ID (from team_id or user_id prefix)
        let adminTeamId = adminUser.team_id;
        if (adminUser.user_id_field) {
          const userIdLower = adminUser.user_id_field.toLowerCase();
          if (userIdLower.includes('_network')) adminTeamId = 1;
          else if (userIdLower.includes('_software')) adminTeamId = 2;
          else if (userIdLower.includes('_hardware')) adminTeamId = 3;
        }

        // Verify admin is team-specific and can assign to this team
        if (adminTeamId && adminTeamId !== assigneeTeamId) {
          return NextResponse.json(
            { error: "Admin can only assign tickets to members of their team" },
            { status: 403 }
          );
        }
      }
    }

    // Check if ticket is already assigned to someone else
    // Allow reassignment if an admin is doing it (assigned_by is provided)
    // This allows admins to reassign tickets that are already assigned
    const isReassignment = ticket._users_id_assign && ticket._users_id_assign !== user_id;
    
    if (isReassignment && !assigned_by) {
      // If ticket is already assigned to someone else and no admin is reassigning it,
      // this is a regular claim attempt which should be rejected
      return NextResponse.json(
        { error: "Ticket is already assigned to another user" },
        { status: 409 }
      );
    }
    
    // If reassigning (ticket already assigned to different user), verify admin permission
    if (isReassignment && assigned_by) {
      const { data: adminUser, error: adminError } = await supabase
        .from("users")
        .select("user_id, team_id, role")
        .or(`user_id.eq.${assigned_by},email.eq.${assigned_by_email || ''}`)
        .single();

      if (adminError || !adminUser || adminUser.role !== 'admin') {
        return NextResponse.json(
          { error: "Only admins can reassign tickets" },
          { status: 403 }
        );
      }
    }

    // Claim the ticket (assign to user and update status to Processing)
    // Note: Column might be _users_id_assign or _users_assign_id depending on schema
    const updateData = {
      status_id: 2, // Processing (assigned)
      status_label: "Processing (assigned)",
      updated_at: new Date().toISOString(),
    };

    // Try both possible column names
    updateData._users_id_assign = user_id;
    // Also try alternative column name if needed
    // updateData._users_assign_id = user_id;

    const { data: updatedTicket, error: updateError } = await supabase
      .from("ticket_details")
      .update(updateData)
      .eq("id", ticket_id)
      .select()
      .single();

    if (updateError) {
      console.error("Error claiming ticket:", updateError);
      return NextResponse.json(
        { error: "Failed to claim ticket", details: updateError.message },
        { status: 500 }
      );
    }

    // Update SLA tracking - marking response as met since ticket is now claimed
    try {
      await slaEngine.processTicketSla(ticket_id);
      console.log(`✅ SLA updated for claimed ticket ${ticket_id}`);
    } catch (slaError) {
      console.error("SLA update error (non-critical):", slaError);
      // Don't fail the claim if SLA update fails
    }

    return NextResponse.json({
      success: true,
      message: "Ticket claimed successfully",
      ticket: updatedTicket,
    });
  } catch (error) {
    console.error("Error claiming ticket:", error);
    return NextResponse.json(
      { error: error.message || "Failed to claim ticket" },
      { status: 500 }
    );
  }
}
