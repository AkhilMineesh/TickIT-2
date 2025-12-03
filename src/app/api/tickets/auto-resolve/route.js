import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ticketAutoResolution } from "@/services/ticket-auto-resolution.service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * POST /api/tickets/auto-resolve
 * Manually trigger auto-resolution for a ticket
 *
 * Body:
 * - ticket_id: Ticket ID to auto-resolve
 * - ticket_type: 'glpi' or 'solman' (default: 'glpi')
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { ticket_id, ticket_type = "glpi" } = body;

    if (!ticket_id) {
      return NextResponse.json(
        { error: "ticket_id is required" },
        { status: 400 }
      );
    }

    if (ticket_type !== "glpi" && ticket_type !== "solman") {
      return NextResponse.json(
        { error: "ticket_type must be 'glpi' or 'solman'" },
        { status: 400 }
      );
    }

    // Fetch ticket from database
    const tableName =
      ticket_type === "glpi" ? "ticket_details" : "solman_tickets";
    const { data: ticket, error: ticketError } = await supabase
      .from(tableName)
      .select("*")
      .eq("id", ticket_id)
      .single();

    if (ticketError || !ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    // Check if ticket can be auto-resolved
    console.log(`🤖 Analyzing ticket ${ticket_id} for auto-resolution...`);
    const analysis = await ticketAutoResolution.analyzeTicketForAutoResolution(
      ticket,
      ticket_type
    );

    if (!analysis.canAutoResolve) {
      return NextResponse.json({
        success: false,
        canAutoResolve: false,
        reason: analysis.reason || "Cannot be auto-resolved",
        confidence: analysis.confidence || 0,
        message: `Ticket cannot be auto-resolved: ${
          analysis.reason || "Requires human intervention"
        }`,
      });
    }

    // Auto-resolve the ticket
    const resolutionResult = await ticketAutoResolution.autoResolveTicket(
      ticket_id,
      analysis,
      ticket_type
    );

    if (!resolutionResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to auto-resolve ticket",
          details: resolutionResult.error,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      canAutoResolve: true,
      autoResolved: true,
      ticket_id: ticket_id,
      ticket_type: ticket_type,
      confidence: analysis.confidence,
      solution: analysis.solution,
      resolutionResult: resolutionResult,
      message: "Ticket auto-resolved successfully",
    });
  } catch (error) {
    console.error("Error in auto-resolve API:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process auto-resolution request",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
