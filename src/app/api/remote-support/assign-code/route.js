import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import {
  assignInstallationCode,
  canInitiateRemoteSupport,
} from "@/services/dwservice.service";

/**
 * POST /api/remote-support/assign-code
 * Assign a DWService installation code to a ticket
 */
export async function POST(request) {
  let ticketId, user;

  try {
    // Parse request body
    const body = await request.json();
    const {
      ticketId: bodyTicketId,
      installationCode,
      agentName,
      requesterUserId,
      ticketSource = "glpi",
      user: userFromClient, // User info passed from client-side
    } = body;

    ticketId = bodyTicketId;

    // Get authenticated user - try from request body first (client-side), then fallback to getUser()
    user = userFromClient;
    if (!user) {
      // Fallback: try to get from localStorage (only works if this runs client-side, which it won't in API route)
      // This is a safety check, but user should always be passed from client
      user = await getUser();
    }

    if (!user || !user.user_id) {
      return NextResponse.json(
        { error: "Unauthorized - User information required" },
        { status: 401 }
      );
    }

    // Validate required fields
    if (!ticketId || !installationCode) {
      return NextResponse.json(
        { error: "Missing required fields: ticketId, installationCode" },
        { status: 400 }
      );
    }

    // Get ticket to check permissions - use server-side Supabase client
    const { createClient } = await import("@supabase/supabase-js");
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: "Server configuration error: Supabase credentials missing" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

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

    // Assign installation code
    const result = await assignInstallationCode(
      ticketId,
      installationCode.trim(),
      agentName || `Agent-${ticketId}`,
      requesterUserId || null,
      user.id || user.user_id,
      ticketSource
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      agentId: result.agentId,
      message: "Installation code assigned successfully",
      instructions: {
        message:
          "Share the installation code and instructions with the requester.",
        requesterSteps: [
          "1. Download DWAgent from the DWService website",
          "2. Install DWAgent on your device",
          '3. During installation, select "Enter installation code"',
          "4. Enter the installation code provided",
          "5. Your device will appear in the support dashboard when ready",
        ],
      },
    });
  } catch (error) {
    console.error("Error assigning installation code:", error);
    console.error("Error details:", {
      message: error.message,
      stack: error.stack,
      user: user?.user_id,
      ticketId,
    });
    return NextResponse.json(
      {
        error: "Internal server error",
        details:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}
