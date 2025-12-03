import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import {
  getTicketAgent,
  updateAgentStatus,
  logConnection,
} from "@/services/dwservice.service";

/**
 * GET /api/remote-support/agent?ticketId=xxx&ticketSource=glpi
 * Get agent information for a ticket
 */
export async function GET(request) {
  try {
    // For GET requests, we can't easily pass user in body, so we'll need to handle this differently
    // For now, we'll skip auth check for GET (or implement proper session-based auth later)
    // The RLS policies in the database will handle security
    const { searchParams } = new URL(request.url);
    const ticketId = searchParams.get("ticketId");
    const ticketSource = searchParams.get("ticketSource") || "glpi";

    if (!ticketId) {
      return NextResponse.json(
        { error: "Missing ticketId parameter" },
        { status: 400 }
      );
    }

    const result = await getTicketAgent(ticketId, ticketSource);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      agent: result.agent,
    });
  } catch (error) {
    console.error("Error fetching agent:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/remote-support/agent
 * Update agent status or log connection
 */
export async function PUT(request) {
  try {
    const body = await request.json();
    const {
      agentId,
      action,
      updates,
      ticketId,
      ticketSource,
      user: userFromClient, // User info passed from client-side
    } = body;

    // Get authenticated user - try from request body first
    let user = userFromClient;
    if (!user) {
      // Fallback
      user = await getUser();
    }

    if (!user || !user.user_id) {
      return NextResponse.json(
        { error: "Unauthorized - User information required" },
        { status: 401 }
      );
    }

    if (!agentId) {
      return NextResponse.json({ error: "Missing agentId" }, { status: 400 });
    }

    // If logging a connection
    if (action === "connect" || action === "disconnect") {
      const result = await logConnection(
        agentId,
        ticketId,
        ticketSource || "glpi",
        user.id || user.user_id,
        action === "connect" ? "started" : "ended"
      );

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        message: `Connection ${action === "connect" ? "started" : "ended"}`,
      });
    }

    // If updating agent status
    if (updates) {
      const result = await updateAgentStatus(agentId, updates);

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        message: "Agent status updated",
      });
    }

    return NextResponse.json(
      { error: "Missing action or updates" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error updating agent:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
