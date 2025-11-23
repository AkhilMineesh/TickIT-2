import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ticketAssignment } from "@/services/ticket-assignment.service";
import { slaEngine } from "@/services/sla-engine.service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * POST /api/tickets/reassign
 * Reassign, escalate, or transfer a ticket
 *
 * Body:
 * - ticket_id: Ticket ID (required)
 * - from_user_id: Current assignee user ID (required)
 * - reason: Reason for reassignment/escalation (required)
 *
 * For reassigning to another team member:
 * - to_user_id: Target user ID (required)
 *
 * For escalating to team head:
 * - escalate_to_head: true (required)
 *
 * For transferring to different team:
 * - to_team_id: Target team ID (required)
 *
 * Examples:
 * 1. Reassign to another member:
 *    { ticket_id: 123, from_user_id: "user1", to_user_id: "user2", reason: "Need help" }
 *
 * 2. Escalate to team head:
 *    { ticket_id: 123, from_user_id: "user1", escalate_to_head: true, reason: "Too complex" }
 *
 * 3. Transfer to different team:
 *    { ticket_id: 123, from_user_id: "user1", to_team_id: 2, reason: "Wrong team" }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      ticket_id,
      from_user_id,
      to_user_id,
      to_team_id,
      escalate_to_head,
      reason,
    } = body;

    // Validate required fields
    if (!ticket_id || !from_user_id || !reason) {
      return NextResponse.json(
        {
          error: "ticket_id, from_user_id, and reason are required",
        },
        { status: 400 }
      );
    }

    // Validate that at least one action is specified
    if (!to_user_id && !escalate_to_head && !to_team_id) {
      return NextResponse.json(
        {
          error:
            "Must specify one of: to_user_id (reassign), escalate_to_head (escalate), or to_team_id (transfer)",
        },
        { status: 400 }
      );
    }

    // Validate that only one action is specified
    const actionCount = [to_user_id, escalate_to_head, to_team_id].filter(
      Boolean
    ).length;
    if (actionCount > 1) {
      return NextResponse.json(
        {
          error:
            "Can only specify one action: to_user_id, escalate_to_head, or to_team_id",
        },
        { status: 400 }
      );
    }

    // Get ticket to verify current assignment
    const { data: ticket, error: ticketError } = await supabase
      .from("ticket_details")
      .select("id, _users_id_assign, _groups_assign_id, status_id")
      .eq("id", ticket_id)
      .single();

    if (ticketError || !ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    // Verify user is an admin (only admins can reassign tickets)
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("user_id, role, is_team_head, team_id")
      .eq("user_id", from_user_id)
      .single();

    if (userError || !user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if user is admin or super admin
    const userRole = user.role?.toLowerCase() || "";
    const isAdmin =
      userRole === "admin" ||
      userRole === "super admin" ||
      userRole === "super_admin";

    if (!isAdmin) {
      return NextResponse.json(
        {
          error: "Only administrators can reassign tickets",
        },
        { status: 403 }
      );
    }

    // Optional: If admin is a team head, they can only reassign their team's tickets
    // If you want admins to reassign ANY ticket, remove this check
    if (
      user.is_team_head &&
      user.team_id &&
      ticket._groups_assign_id !== user.team_id
    ) {
      return NextResponse.json(
        {
          error: "Team heads can only reassign tickets from their own team",
        },
        { status: 403 }
      );
    }

    let result;

    // Case 1: Reassign to another team member
    if (to_user_id) {
      if (from_user_id === to_user_id) {
        return NextResponse.json(
          { error: "Cannot reassign ticket to the same user" },
          { status: 400 }
        );
      }

      try {
        result = await ticketAssignment.reassignTicket(
          ticket_id,
          from_user_id,
          to_user_id,
          reason
        );
      } catch (error) {
        console.error("Error reassigning ticket:", error);
        return NextResponse.json(
          {
            error: "Failed to reassign ticket",
            details: error.message,
          },
          { status: 500 }
        );
      }
    }
    // Case 2: Escalate to team head
    else if (escalate_to_head) {
      try {
        result = await ticketAssignment.escalateToTeamHead(
          ticket_id,
          from_user_id,
          reason
        );
      } catch (error) {
        console.error("Error escalating ticket:", error);
        return NextResponse.json(
          {
            error: "Failed to escalate ticket",
            details: error.message,
          },
          { status: 500 }
        );
      }
    }
    // Case 3: Transfer to different team
    else if (to_team_id) {
      try {
        result = await ticketAssignment.transferToTeam(
          ticket_id,
          to_team_id,
          from_user_id,
          reason
        );
      } catch (error) {
        console.error("Error transferring ticket:", error);
        return NextResponse.json(
          {
            error: "Failed to transfer ticket",
            details: error.message,
          },
          { status: 500 }
        );
      }
    }

    // Update SLA tracking after reassignment
    // This will reset the resolution deadline and status to "pending" for the new assignee
    try {
      // First, explicitly reset SLA status to pending and clear resolved_at
      // This ensures the ticket gets a fresh SLA start for the new assignee
      const { error: resetError } = await supabase
        .from("sla_tracking")
        .update({
          resolution_status: "pending",
          response_status: "pending",
          resolved_at: null,
          responded_at: null,
        })
        .eq("ticket_id", ticket_id);

      if (resetError) {
        console.error("Error resetting SLA status:", resetError);
      } else {
        console.log(
          `✅ SLA status reset to pending for reassigned ticket ${ticket_id}`
        );
      }

      // Then process SLA to recalculate deadlines from reassignment time
      await slaEngine.processTicketSla(ticket_id);
      console.log(`✅ SLA updated for reassigned ticket ${ticket_id}`);
    } catch (slaError) {
      console.error("SLA update error (non-critical):", slaError);
      // Don't fail the reassignment if SLA update fails
    }

    return NextResponse.json({
      success: true,
      message: result?.success
        ? "Ticket reassigned successfully"
        : "Ticket reassigned",
      ticket_id: result?.ticketId || ticket_id,
      assigned_to: result?.assignedTo || null,
      transferred_to_team: result?.transferredToTeam || null,
      action: to_user_id
        ? "reassigned"
        : escalate_to_head
        ? "escalated_to_head"
        : "transferred_to_team",
    });
  } catch (error) {
    console.error("Error in reassign API:", error);
    return NextResponse.json(
      { error: error.message || "Failed to reassign ticket" },
      { status: 500 }
    );
  }
}
