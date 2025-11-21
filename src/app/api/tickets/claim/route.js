import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { slaEngine } from "@/services/sla-engine.service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * POST /api/tickets/claim
 * Claim a ticket (assign it to a support team member)
 *
 * Body:
 * - ticket_id: Ticket ID to claim
 * - user_id: User ID of the support team member claiming the ticket
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { ticket_id, user_id } = body;

    if (!ticket_id || !user_id) {
      return NextResponse.json(
        { error: "ticket_id and user_id are required" },
        { status: 400 }
      );
    }

    // Get ticket to check current status
    const { data: ticket, error: ticketError } = await supabase
      .from("ticket_details")
      .select("*")
      .eq("id", ticket_id)
      .single();

    if (ticketError || !ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    // Check if ticket is already assigned
    if (ticket._users_id_assign && ticket._users_id_assign !== user_id) {
      return NextResponse.json(
        { error: "Ticket is already assigned to another user" },
        { status: 409 }
      );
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
