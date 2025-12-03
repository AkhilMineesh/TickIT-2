import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import {
  generateRemoteSupportLink,
  canInitiateRemoteSupport,
  logRemoteSession,
} from "@/services/dwservice.service";

/**
 * POST /api/remote-support/generate
 * Generate a remote support link for a ticket
 */
export async function POST(request) {
  try {
    // Get authenticated user
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse request body
    const body = await request.json();
    const {
      ticketId,
      requesterEmail,
      requesterName,
      ticketSource = "glpi",
    } = body;

    // Validate required fields
    if (!ticketId || !requesterEmail) {
      return NextResponse.json(
        { error: "Missing required fields: ticketId, requesterEmail" },
        { status: 400 }
      );
    }

    // Get ticket to check permissions
    const { supabase } = await import("@/lib/supabaseClient");
    const tableName =
      ticketSource === "sap" ? "solman_tickets" : "ticket_details";

    const { data: ticket, error: ticketError } = await supabase
      .from(tableName)
      .select("*")
      .eq("id", ticketId)
      .single();

    if (ticketError || !ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    // Check if user can initiate remote support
    if (!canInitiateRemoteSupport(ticket, user)) {
      return NextResponse.json(
        {
          error:
            "You do not have permission to initiate remote support for this ticket",
        },
        { status: 403 }
      );
    }

    // Generate remote support link
    const result = await generateRemoteSupportLink(
      ticketId,
      requesterEmail,
      requesterName || "User"
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    // Log the session initiation
    await logRemoteSession(
      ticketId,
      result.sessionId,
      "started",
      user.id,
      ticketSource
    );

    return NextResponse.json({
      success: true,
      link: result.link,
      sessionId: result.sessionId,
      expiresAt: result.expiresAt,
      instructions: {
        message:
          "Remote support link generated. Share this link with the requester.",
        requesterSteps: [
          "1. Click the link to open it in your browser",
          '2. Click "Allow" when prompted',
          "3. Support staff will be able to assist you",
        ],
      },
    });
  } catch (error) {
    console.error("Error generating remote support link:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
