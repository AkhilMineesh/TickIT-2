import { NextResponse } from "next/server";
import { glpi } from "@/lib/glpi";
import { executeTicketAction } from "@/services/supabase.service";

/**
 * GLPI Webhook Endpoint
 *
 * This endpoint receives webhook notifications from GLPI when tickets are updated.
 *
 * To set up GLPI webhooks, you can:
 * 1. Use a GLPI webhook plugin (if available)
 * 2. Configure GLPI notifications to call this endpoint
 * 3. Use a polling mechanism instead (see /api/glpi/sync route)
 *
 * Expected payload format:
 * {
 *   event: 'update' | 'create' | 'delete',
 *   ticket_id: number,
 *   data?: object  // Optional: full ticket data
 * }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    console.log("🔔 GLPI Webhook received:", body);

    // Verify webhook secret if configured
    const webhookSecret = process.env.GLPI_WEBHOOK_SECRET;
    if (webhookSecret && body.secret !== webhookSecret) {
      console.warn("⚠️ Invalid webhook secret");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { event, ticket_id, data } = body;

    if (!event || !ticket_id) {
      return NextResponse.json(
        { error: "Missing required fields: event, ticket_id" },
        { status: 400 }
      );
    }

    // Fetch full ticket data from GLPI if not provided
    let ticketData = data;
    if (!ticketData) {
      try {
        ticketData = await glpi.getTicket(ticket_id);
        console.log(`📋 Fetched ticket ${ticket_id} from GLPI:`, ticketData);
      } catch (error) {
        console.error(`❌ Failed to fetch ticket ${ticket_id}:`, error);
        return NextResponse.json(
          { error: `Failed to fetch ticket: ${error.message}` },
          { status: 500 }
        );
      }
    }

    // Sync to Supabase
    try {
      const action = event === "create" ? "create" : "update";
      const result = await executeTicketAction(action, {
        id: ticket_id,
        ...ticketData,
      });

      console.log(`✅ Ticket ${ticket_id} synced to Supabase:`, result);

      return NextResponse.json({
        success: true,
        event,
        ticket_id,
        synced: true,
        result,
      });
    } catch (syncError) {
      console.error(
        `❌ Failed to sync ticket ${ticket_id} to Supabase:`,
        syncError
      );
      return NextResponse.json(
        {
          success: false,
          error: `Sync failed: ${syncError.message}`,
          ticket_id,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("💥 GLPI Webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed", details: error.message },
      { status: 500 }
    );
  }
}

// Health check
export async function GET() {
  return NextResponse.json({
    service: "glpi-webhook",
    status: "active",
    endpoint: "/api/glpi/webhook",
    description:
      "Receives webhook notifications from GLPI when tickets are updated",
  });
}

