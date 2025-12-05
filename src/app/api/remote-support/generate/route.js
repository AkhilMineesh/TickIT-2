import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import {
  canInitiateRemoteSupport,
  getInstallationInstructions,
  getDWServiceDashboardUrl,
} from "@/services/dwservice.service";

/**
 * POST /api/remote-support/generate
 * Get DWService installation instructions and dashboard URL
 * Note: This endpoint provides instructions for setting up remote support
 * The actual installation code assignment happens via /api/remote-support/assign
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
      ticketSource = "glpi",
    } = body;

    // Validate required fields
    if (!ticketId) {
      return NextResponse.json(
        { error: "Missing required field: ticketId" },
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

    // Get installation instructions and dashboard URL
    const instructions = getInstallationInstructions();
    const dashboardUrl = getDWServiceDashboardUrl();

    return NextResponse.json({
      success: true,
      dashboardUrl,
      instructions: instructions.forSupport,
      requesterInstructions: instructions.forRequester,
      message:
        "To provide remote support, create an agent in DWService and assign the installation code to this ticket.",
    });
  } catch (error) {
    console.error("Error getting remote support information:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
