/**
 * POST /api/agent/result
 * Agent result endpoint - agent posts execution results here
 */
import { NextResponse } from "next/server";
import { updateTaskResult } from "@/services/agent-tasks.service";

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      taskId,
      deviceId,
      status, // 'running', 'completed', 'failed', 'awaiting_confirmation', 'cancelled'
      output,
      error: errorMessage,
      exitCode,
      executionTimeMs,
      userConfirmed, // Optional: set to true when user confirms
    } = body;

    if (!taskId || !deviceId || !status) {
      return NextResponse.json(
        { error: "Missing required fields: taskId, deviceId, status" },
        { status: 400 }
      );
    }

    const updates = {
      status,
    };

    if (output !== undefined) {
      updates.result_output = output;
    }

    if (errorMessage !== undefined) {
      updates.result_error = errorMessage;
    }

    if (exitCode !== undefined) {
      updates.result_exit_code = exitCode;
    }

    if (executionTimeMs !== undefined) {
      updates.execution_time_ms = executionTimeMs;
    }

    if (userConfirmed !== undefined) {
      updates.user_confirmed = userConfirmed;
      // If user confirmed and status is awaiting_confirmation, change to pending
      if (userConfirmed && status === "awaiting_confirmation") {
        updates.status = "pending";
      }
    }

    const result = await updateTaskResult(taskId, updates);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Task result updated",
    });
  } catch (error) {
    console.error("Error in agent result endpoint:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
