import { NextResponse } from "next/server";
import { glpiPollingService } from "@/services/glpi-polling.service";
import { glpi } from "@/lib/glpi";
import { executeTicketAction } from "@/services/supabase.service";

/**
 * GLPI Sync Endpoint (Cron Job)
 *
 * This endpoint polls GLPI REST API and syncs ticket data to Supabase.
 * 
 * Usage:
 * 1. Called automatically by Vercel Cron (every 5 minutes - see vercel.json)
 * 2. Can be called manually via POST request
 * 3. Supports query parameters for custom sync windows
 *
 * Request body (optional):
 * - sinceMinutes: Override sync window (sync tickets from last N minutes)
 * - maxTickets: Maximum tickets to sync per run (default: 1000)
 * - batchSize: Tickets per API call (default: 100)
 * 
 * Response:
 * - success: boolean
 * - summary: Sync statistics
 * - synced: Array of successfully synced tickets
 * - failed: Array of failed syncs
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      sinceMinutes = null, // Override: sync from last N minutes
      maxTickets = 1000,
      batchSize = 100,
    } = body;

    console.log("🔄 Starting GLPI polling sync...", {
      sinceMinutes,
      maxTickets,
      batchSize,
    });

    // Execute the sync
    const results = await glpiPollingService.syncTicketsFromGLPI({
      sinceMinutes,
      maxTickets,
      batchSize,
    });

    return NextResponse.json({
      success: true,
      ...results,
    });
  } catch (error) {
    console.error("💥 GLPI polling sync error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Sync failed",
        details: error.message,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint - Handles both cron calls and status requests
 * Works with both Vercel Cron and Render Cron
 */
export async function GET(request) {
  try {
    // Check if this is a cron request
    // Vercel adds x-vercel-cron header, Render can be identified by cron query param or user agent
    const cronHeader = request.headers.get("x-vercel-cron");
    const userAgent = request.headers.get("user-agent") || "";
    const url = new URL(request.url);
    const isCronRequest = 
      cronHeader === "1" || 
      url.searchParams.get("cron") === "true" ||
      url.searchParams.get("trigger") === "cron" ||
      userAgent.includes("curl") || // Render cron uses curl
      userAgent.includes("Render");

    if (isCronRequest) {
      // This is a cron execution - run the sync
      console.log("🕐 Cron job triggered GLPI sync...");

      const results = await glpiPollingService.syncTicketsFromGLPI({
        sinceMinutes: null, // Use last sync time
        maxTickets: 1000,
        batchSize: 100,
      });

      return NextResponse.json({
        success: true,
        triggered_by: "cron",
        ...results,
      });
    }

    // Regular GET request - return status
    const status = await glpiPollingService.getSyncStatus();
    
    return NextResponse.json({
      service: "glpi-polling-sync",
      status: "active",
      endpoint: "/api/glpi/sync",
      description: "Polls GLPI REST API and syncs ticket data to Supabase",
      lastSyncTime: status.lastSyncTime,
      usage: {
        method: "POST",
        body: {
          sinceMinutes: "number (optional) - Override sync window in minutes",
          maxTickets: "number (optional) - Max tickets per run (default: 1000)",
          batchSize: "number (optional) - Tickets per API call (default: 100)",
        },
      },
      cron: {
        schedule: "*/5 * * * *", // Every 5 minutes
        description: "Configured in vercel.json - runs automatically",
        method: "GET",
      },
    });
  } catch (error) {
    console.error("Error in GET handler:", error);
    return NextResponse.json(
      {
        service: "glpi-polling-sync",
        status: "error",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

