import { NextResponse } from "next/server";
import { slaEngine } from "@/services/sla-engine.service";

/**
 * POST /api/sla/process
 * Process SLA for a specific ticket or all tickets
 *
 * Body:
 * - ticket_id (optional): Process specific ticket
 * - process_all (optional): Process all active tickets
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { ticket_id, process_all } = body;

    if (ticket_id) {
      // Process single ticket
      const result = await slaEngine.processTicketSla(ticket_id);
      return NextResponse.json({
        success: true,
        ticket_id,
        result,
      });
    } else if (process_all) {
      // Process all tickets
      await slaEngine.processAllTicketsSla();
      return NextResponse.json({
        success: true,
        message: "SLA processing completed for all tickets",
      });
    } else {
      return NextResponse.json(
        { error: "Either ticket_id or process_all must be provided" },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("SLA processing error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process SLA" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/sla/process?ticket_id=123
 * Get SLA status for a ticket (processes it first to get updated values)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const ticketId = searchParams.get("ticket_id");

    if (!ticketId) {
      return NextResponse.json(
        { error: "ticket_id parameter is required" },
        { status: 400 }
      );
    }

    // Process the ticket first to update time remaining and status
    const processed = await slaEngine.processTicketSla(parseInt(ticketId));
    
    // Get the updated status
    const status = processed || await slaEngine.getSlaStatus(parseInt(ticketId));
    const alerts = await slaEngine.getTicketAlerts(parseInt(ticketId));

    return NextResponse.json({
      success: true,
      ticket_id: parseInt(ticketId),
      status,
      alerts,
    });
  } catch (error) {
    console.error("Error getting SLA status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to get SLA status" },
      { status: 500 }
    );
  }
}
