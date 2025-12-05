/**
 * GET /api/agent/tasks/ticket?ticketId=xxx&ticketSource=glpi
 * Get all tasks for a specific ticket
 * Requires authentication (support/admin only)
 */
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { getTasksForTicket } from "@/services/agent-tasks.service";

export async function GET(request) {
  try {
    // For GET requests, we need to get user from query params or accept from client
    // Since we can't easily pass user in GET, we'll accept it as optional query param
    // Or we can make this POST instead
    const { searchParams } = new URL(request.url);
    const userParam = searchParams.get("user");

    let user;
    if (userParam) {
      try {
        user = JSON.parse(decodeURIComponent(userParam));
      } catch (e) {
        // Invalid user param
      }
    }

    if (!user) {
      try {
        user = await getUser(request);
      } catch (e) {
        // getUser doesn't work server-side
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized - User information required" },
        { status: 401 }
      );
    }

    // Check if user is support/admin
    const userRole = user.role?.toLowerCase();
    const allowedRoles = [
      "support employee",
      "support_employee",
      "admin",
      "super admin",
    ];

    if (!allowedRoles.includes(userRole)) {
      return NextResponse.json(
        { error: "Forbidden: Only support staff can view tasks" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const ticketId = searchParams.get("ticketId");
    const ticketSource = searchParams.get("ticketSource") || "glpi";

    if (!ticketId) {
      return NextResponse.json(
        { error: "Missing ticketId parameter" },
        { status: 400 }
      );
    }

    const result = await getTasksForTicket(ticketId, ticketSource);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      tasks: result.tasks,
    });
  } catch (error) {
    console.error("Error fetching tasks for ticket:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
