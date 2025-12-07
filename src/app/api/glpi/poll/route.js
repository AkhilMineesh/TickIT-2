import { NextResponse } from "next/server";
import { glpiPoller } from "@/services/glpi-poller.service";

/**
 * GLPI Poller API Endpoint
 * 
 * Manages the continuous polling service for GLPI tickets.
 * Similar to the email listener, this service polls GLPI every minute for new tickets.
 * 
 * Actions:
 * - POST with action='start': Start the poller
 * - POST with action='stop': Stop the poller
 * - POST with action='check': Manually trigger a check for new tickets
 * - GET: Get poller status
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action = "check" } = body;

    console.log(`🛠️ GLPI Poller API called with action: ${action}`);

    switch (action) {
      case "start":
        glpiPoller.start();
        return NextResponse.json({
          success: true,
          action: "started",
          message: "GLPI poller started (polling every 1 minute)",
          status: glpiPoller.getStatus(),
        });

      case "stop":
        glpiPoller.stop();
        return NextResponse.json({
          success: true,
          action: "stopped",
          message: "GLPI poller stopped",
          status: glpiPoller.getStatus(),
        });

      case "check":
        // Manually trigger a check for new tickets
        const results = await glpiPoller.checkNewTickets();
        return NextResponse.json({
          success: true,
          action: "checked",
          results,
          status: glpiPoller.getStatus(),
        });

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}`, success: false },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("💥 GLPI Poller API error:", error);
    return NextResponse.json(
      {
        error: error.message,
        success: false,
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint - Get poller status
 */
export async function GET() {
  try {
    const status = glpiPoller.getStatus();
    return NextResponse.json({
      service: "glpi-poller",
      status: status.isRunning ? "running" : "stopped",
      endpoint: "/api/glpi/poll",
      description:
        "Continuously polls GLPI for new tickets every minute (similar to email listener)",
      ...status,
      usage: {
        start: "POST { action: 'start' }",
        stop: "POST { action: 'stop' }",
        check: "POST { action: 'check' }",
        status: "GET",
      },
    });
  } catch (error) {
    console.error("Error getting GLPI poller status:", error);
    return NextResponse.json(
      {
        service: "glpi-poller",
        status: "error",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

