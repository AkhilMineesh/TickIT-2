/**
 * GET /api/agent/tasks?deviceId=PCNAME
 * Agent polling endpoint - returns pending tasks for a device
 * Uses long-polling: waits up to 30 seconds for new tasks
 */
import { NextResponse } from "next/server";
import {
  getPendingTasks,
  registerDevice,
} from "@/services/agent-tasks.service";
import os from "os";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const deviceId = searchParams.get("deviceId");

    if (!deviceId) {
      return NextResponse.json(
        { error: "Missing deviceId parameter" },
        { status: 400 }
      );
    }

    // Register/update device (heartbeat)
    const osInfo = {
      platform: os.platform(),
      arch: os.arch(),
      hostname: os.hostname(),
      type: os.type(),
    };

    await registerDevice(deviceId, {
      deviceName: os.hostname(),
      osInfo,
    });

    // Long-polling: check for tasks multiple times over 30 seconds
    const maxWaitTime = 30000; // 30 seconds
    const pollInterval = 2000; // Check every 2 seconds
    const maxPolls = Math.floor(maxWaitTime / pollInterval);

    for (let i = 0; i < maxPolls; i++) {
      const result = await getPendingTasks(deviceId);

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 500 });
      }

      // If we have tasks, return immediately
      if (result.tasks && result.tasks.length > 0) {
        return NextResponse.json({
          success: true,
          tasks: result.tasks,
        });
      }

      // Wait before next poll (except on last iteration)
      if (i < maxPolls - 1) {
        await new Promise((resolve) => setTimeout(resolve, pollInterval));
      }
    }

    // No tasks found after polling
    return NextResponse.json({
      success: true,
      tasks: [],
    });
  } catch (error) {
    console.error("Error in agent tasks endpoint:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
