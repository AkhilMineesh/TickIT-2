import { NextResponse } from "next/server";
import { glpi } from "@/lib/glpi";
import { executeTicketAction } from "@/services/supabase.service";
import { createClient } from "@supabase/supabase-js";

// Create Supabase client with service role for server-side operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * GLPI Sync Endpoint
 *
 * This endpoint syncs ticket updates from GLPI to Supabase.
 * Can be called:
 * 1. Manually via API call
 * 2. Periodically via cron job or scheduled task
 * 3. After specific events
 *
 * Query parameters:
 * - ticket_id: Sync specific ticket (optional)
 * - since: Sync tickets updated since this timestamp (ISO format)
 * - limit: Maximum number of tickets to sync (default: 100)
 */
export async function POST(request) {
  try {
    const {
      ticket_id,
      since,
      limit = 100,
    } = await request.json().catch(() => ({}));

    console.log("🔄 Starting GLPI sync...", { ticket_id, since, limit });

    let syncedCount = 0;
    let errors = [];

    // Sync specific ticket
    if (ticket_id) {
      try {
        const ticketData = await glpi.getTicket(ticket_id);
        const result = await executeTicketAction("update", {
          id: ticket_id,
          ...ticketData,
        });
        syncedCount++;
        console.log(`✅ Synced ticket ${ticket_id}`);

        return NextResponse.json({
          success: true,
          synced_count: 1,
          ticket_id,
          result,
        });
      } catch (error) {
        console.error(`❌ Failed to sync ticket ${ticket_id}:`, error);
        return NextResponse.json(
          { error: `Sync failed: ${error.message}`, ticket_id },
          { status: 500 }
        );
      }
    }

    // Sync multiple tickets
    try {
      // Get tickets from Supabase that need syncing
      let query = supabase
        .from("ticket_details")
        .select("id")
        .order("updated_at", { ascending: false })
        .limit(parseInt(limit));

      if (since) {
        query = query.gte("updated_at", since);
      }

      const { data: localTickets, error: queryError } = await query;

      if (queryError) throw queryError;

      if (!localTickets || localTickets.length === 0) {
        return NextResponse.json({
          success: true,
          synced_count: 0,
          message: "No tickets to sync",
        });
      }

      // Sync each ticket
      for (const localTicket of localTickets) {
        try {
          const ticketId = localTicket.id;
          const glpiTicket = await glpi.getTicket(ticketId);

          await executeTicketAction("update", {
            id: ticketId,
            ...glpiTicket,
          });

          syncedCount++;
          console.log(`✅ Synced ticket ${ticketId}`);
        } catch (ticketError) {
          console.error(
            `❌ Failed to sync ticket ${localTicket.id}:`,
            ticketError
          );
          errors.push({
            ticket_id: localTicket.id,
            error: ticketError.message,
          });
        }
      }

      return NextResponse.json({
        success: true,
        synced_count: syncedCount,
        total_checked: localTickets.length,
        errors: errors.length > 0 ? errors : undefined,
      });
    } catch (error) {
      console.error("💥 GLPI sync error:", error);
      return NextResponse.json(
        { error: "Sync failed", details: error.message },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("💥 GLPI Sync endpoint error:", error);
    return NextResponse.json(
      { error: "Request processing failed", details: error.message },
      { status: 500 }
    );
  }
}

// Get sync status
export async function GET() {
  return NextResponse.json({
    service: "glpi-sync",
    status: "active",
    endpoint: "/api/glpi/sync",
    description: "Syncs ticket updates from GLPI to Supabase",
    usage: {
      method: "POST",
      body: {
        ticket_id: "number (optional) - Sync specific ticket",
        since:
          "string (optional) - ISO timestamp to sync tickets updated since",
        limit: "number (optional) - Max tickets to sync (default: 100)",
      },
    },
  });
}
