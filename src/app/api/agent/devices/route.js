/**
 * POST /api/agent/devices
 * Get all registered devices
 * Requires authentication (support/admin only)
 */
import { NextResponse } from "next/server";
import { getAllDevices } from "@/services/agent-tasks.service";

export async function POST(request) {
  try {
    // Parse request body to get user info from client
    const body = await request.json();
    const { user: userFromClient } = body;

    // Get authenticated user from request body
    const user = userFromClient;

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
        { error: "Forbidden: Only support staff can view devices" },
        { status: 403 }
      );
    }

    const result = await getAllDevices();

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      devices: result.devices,
    });
  } catch (error) {
    console.error("Error fetching devices:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
