import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getLinkedTickets } from "@/services/ticket-similarity.service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * GET /api/tickets/linked?parent_id=X&parent_type=glpi|solman
 * Get all linked tickets for a parent ticket
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const parentId = searchParams.get("parent_id");
    const parentType = searchParams.get("parent_type");

    if (!parentId || !parentType) {
      return NextResponse.json(
        { error: "parent_id and parent_type are required" },
        { status: 400 }
      );
    }

    if (!["glpi", "solman"].includes(parentType)) {
      return NextResponse.json(
        { error: "parent_type must be 'glpi' or 'solman'" },
        { status: 400 }
      );
    }

    const linkedTickets = await getLinkedTickets(
      parseInt(parentId),
      parentType
    );

    return NextResponse.json({
      success: true,
      linked_tickets: linkedTickets,
      count: linkedTickets.length,
    });
  } catch (error) {
    console.error("Error fetching linked tickets:", error);
    return NextResponse.json(
      { error: "Failed to fetch linked tickets", details: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tickets/linked
 * Accept or reject resolution for a linked ticket
 *
 * Body:
 * - ticket_id: Linked ticket ID
 * - ticket_type: 'glpi' or 'solman'
 * - action: 'accept' or 'reject'
 * - user_id: User ID of the ticket requester
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { ticket_id, ticket_type, action, user_id } = body;

    if (!ticket_id || !ticket_type || !action || !user_id) {
      return NextResponse.json(
        {
          error:
            "ticket_id, ticket_type, action, and user_id are required",
        },
        { status: 400 }
      );
    }

    if (!["glpi", "solman"].includes(ticket_type)) {
      return NextResponse.json(
        { error: "ticket_type must be 'glpi' or 'solman'" },
        { status: 400 }
      );
    }

    if (!["accept", "reject"].includes(action)) {
      return NextResponse.json(
        { error: "action must be 'accept' or 'reject'" },
        { status: 400 }
      );
    }

    const tableName =
      ticket_type === "glpi" ? "ticket_details" : "solman_tickets";

    // Get ticket to verify it's linked and user is the requester
    const { data: ticket, error: ticketError } = await supabase
      .from(tableName)
      .select("*")
      .eq("id", ticket_id)
      .single();

    if (ticketError || !ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    if (!ticket.is_linked) {
      return NextResponse.json(
        { error: "This ticket is not a linked ticket" },
        { status: 400 }
      );
    }

    // Verify user is the requester
    const requesterField =
      ticket_type === "glpi" ? "_users_requester_id" : "requester_email";
    let isRequester = false;

    if (ticket_type === "glpi") {
      isRequester = ticket[requesterField] === user_id;
    } else {
      // For Solman, check by email
      const { data: user } = await supabase
        .from("users")
        .select("email")
        .eq("user_id", user_id)
        .single();
      isRequester = user?.email === ticket.requester_email;
    }

    if (!isRequester) {
      return NextResponse.json(
        { error: "You are not the requester of this ticket" },
        { status: 403 }
      );
    }

    // Update ticket based on action
    const updateData = {
      updated_at: new Date().toISOString(),
    };

    if (action === "accept") {
      // Mark ticket as solved
      updateData.linked_ticket_status = "accepted";
      updateData.resolution_accepted_at = new Date().toISOString();
      if (ticket_type === "glpi") {
        updateData.status_id = 5;
        updateData.status_label = "Solved";
      } else {
        updateData.status = "Solved";
      }
    } else {
      // Reject resolution - mark for official creation
      updateData.linked_ticket_status = "rejected";
      // Ticket will be officially created and assigned
      if (ticket_type === "glpi") {
        updateData.status_id = 1; // New
        updateData.status_label = "New";
        // Remove linking so it can be assigned normally
        updateData.is_linked = false;
        updateData.parent_ticket_id = null;
        updateData.parent_ticket_type = null;
      } else {
        updateData.status = "New";
        updateData.is_linked = false;
        updateData.parent_ticket_id = null;
        updateData.parent_ticket_type = null;
      }
    }

    const { data: updatedTicket, error: updateError } = await supabase
      .from(tableName)
      .update(updateData)
      .eq("id", ticket_id)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating linked ticket:", updateError);
      return NextResponse.json(
        {
          error: "Failed to update linked ticket",
          details: updateError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Resolution ${action}ed successfully`,
      ticket: updatedTicket,
    });
  } catch (error) {
    console.error("Error processing linked ticket action:", error);
    return NextResponse.json(
      { error: "Failed to process action", details: error.message },
      { status: 500 }
    );
  }
}

