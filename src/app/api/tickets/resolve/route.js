import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { slaEngine } from "@/services/sla-engine.service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * POST /api/tickets/resolve
 * Resolve a GLPI ticket (from ticket_details table)
 *
 * Body:
 * - ticket_id: Ticket ID to resolve
 * - status_id: Status ID (5=Solved, 6=Closed)
 * - resolution_notes: Resolution steps/notes
 * - user_id: User ID of the person resolving the ticket
 * - user_email: Email of the person resolving the ticket
 * - team_id: Team ID of the user
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { ticket_id, status_id = 5, resolution_notes, user_id, user_email, team_id } = body;

    if (!ticket_id) {
      return NextResponse.json(
        { error: "ticket_id is required" },
        { status: 400 }
      );
    }

    if (!resolution_notes || !resolution_notes.trim()) {
      return NextResponse.json(
        { error: "resolution_notes is required" },
        { status: 400 }
      );
    }

    // Get ticket to verify it exists and check team assignment
    const { data: ticket, error: ticketError } = await supabase
      .from("ticket_details")
      .select("*")
      .eq("id", ticket_id)
      .single();

    if (ticketError || !ticket) {
      return NextResponse.json(
        { error: "Ticket not found" },
        { status: 404 }
      );
    }

    // Verify user is a support team member
    if (user_id || user_email) {
      const userQuery = user_id
        ? supabase.from("users").select("role, team_id, user_id").eq("user_id", user_id).single()
        : supabase.from("users").select("role, team_id, user_id").eq("email", user_email).single();

      const { data: user, error: userError } = await userQuery;

      if (userError || !user) {
        return NextResponse.json(
          { error: "User not found" },
          { status: 404 }
        );
      }

      // Get user's effective team ID (from team_id field or user_id prefix)
      let effectiveUserTeamId = user.team_id;
      if (user.user_id) {
        const userIdLower = user.user_id.toLowerCase();
        if (userIdLower.includes("_network")) effectiveUserTeamId = 1;
        else if (userIdLower.includes("_software")) effectiveUserTeamId = 2;
        else if (userIdLower.includes("_hardware")) effectiveUserTeamId = 3;
      }

      // Verify user is a support team member (admin with team_id or support employee)
      const isSupportTeamMember =
        (user.role === "admin" && effectiveUserTeamId) ||
        (user.role === "support employee" && effectiveUserTeamId);

      if (!isSupportTeamMember) {
        return NextResponse.json(
          { error: "Only support team members can resolve tickets" },
          { status: 403 }
        );
      }

      // Verify ticket belongs to user's team
      const ticketTeamId = ticket._groups_assign_id || ticket._groups_id_assign;
      if (ticketTeamId && ticketTeamId !== effectiveUserTeamId) {
        return NextResponse.json(
          { error: "You can only resolve tickets assigned to your team" },
          { status: 403 }
        );
      }
    }

    // Map status_id to status_label
    const statusLabels = {
      5: "Solved",
      6: "Closed",
    };

    const status_label = statusLabels[status_id] || "Solved";

    // Update ticket status and resolution notes
    const { data: updatedTicket, error: updateError } = await supabase
      .from("ticket_details")
      .update({
        status_id: status_id,
        status_label: status_label,
        updated_at: new Date().toISOString(),
        // Store resolution notes in comments or a dedicated field if available
        // Note: Adjust field name based on your schema
      })
      .eq("id", ticket_id)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating ticket:", updateError);
      return NextResponse.json(
        {
          error: "Failed to resolve ticket",
          details: updateError.message,
        },
        { status: 500 }
      );
    }

    // Update SLA tracking
    try {
      await slaEngine.processTicketSla(ticket_id);
      console.log(`✅ SLA updated for resolved ticket ${ticket_id}`);
    } catch (slaError) {
      console.error("SLA update error (non-critical):", slaError);
      // Don't fail the update if SLA update fails
    }

    // Return ticket data in format expected by the frontend
    const resolvedTicket = {
      ...updatedTicket,
      resolution_notes: resolution_notes.trim(),
      resolution: resolution_notes.trim(),
      status: status_label,
    };

    return NextResponse.json({
      success: true,
      message: "Ticket resolved successfully",
      ticket: resolvedTicket,
      shouldCreateKBArticle: true, // Flag for KB article creation
    });
  } catch (error) {
    console.error("Error resolving ticket:", error);
    return NextResponse.json(
      { error: error.message || "Failed to resolve ticket" },
      { status: 500 }
    );
  }
}

