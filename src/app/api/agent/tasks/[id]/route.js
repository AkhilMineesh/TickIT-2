/**
 * GET /api/agent/tasks/[id]
 * Get a single task by ID
 * Note: This endpoint doesn't require authentication for now to allow UI polling
 * RLS policies in the database will handle security
 */
import { NextResponse } from "next/server";
import { getTaskById } from "@/services/agent-tasks.service";

export async function GET(request, { params }) {
  try {
    const { id: taskId } = await params;

    if (!taskId) {
      return NextResponse.json({ error: "Missing task ID" }, { status: 400 });
    }

    const result = await getTaskById(taskId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      task: result.task,
    });
  } catch (error) {
    console.error("Error fetching task:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
