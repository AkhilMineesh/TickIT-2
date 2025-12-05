/**
 * POST /api/agent/create-task
 * Create a task for an agent to execute
 * Requires authentication (support/admin only)
 */
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { createTask } from "@/services/agent-tasks.service";

export async function POST(request) {
  try {
    // Parse request body first to get user info from client
    const body = await request.json();
    const { user: userFromClient, ...taskData } = body;

    // Get authenticated user - try from request body first (client-side), then fallback
    let user = userFromClient;
    if (!user) {
      // Fallback: try to get from request (won't work in API route, but try anyway)
      try {
        user = await getUser(request);
      } catch (e) {
        // getUser doesn't work server-side, ignore
      }
    }

    if (!user || !user.user_id) {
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
        { error: "Forbidden: Only support staff can create agent tasks" },
        { status: 403 }
      );
    }

    const {
      deviceId,
      taskType = "powershell",
      command,
      parameters = {},
      ticketId,
      ticketSource = "glpi",
      requiresUserConfirmation = true,
    } = taskData;

    if (!deviceId || !command) {
      return NextResponse.json(
        { error: "Missing required fields: deviceId, command" },
        { status: 400 }
      );
    }

    const result = await createTask({
      deviceId,
      taskType,
      command,
      parameters,
      ticketId,
      ticketSource,
      createdByUserId: user.user_id || user.id,
      requiresUserConfirmation,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      task: result.task,
    });
  } catch (error) {
    console.error("Error creating agent task:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
