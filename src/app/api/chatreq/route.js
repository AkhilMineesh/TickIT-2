import { NextResponse } from "next/server";
import { processUserRequest } from "@/services/pipeline.service";

export async function POST(request) {
  try {
    const { message, user_email } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Execute the 4-part pipeline (now includes general/self-service)
    // Pass 'chat' as source and user_email if available
    const pipelineResult = await processUserRequest(
      message,
      "chat",
      user_email || null
    );

    // Normalize response structure - KB responses return directly, normal flow returns { action, requestBody, result }
    const normalizedPipeline =
      pipelineResult.action === "knowledge_base"
        ? pipelineResult // KB response is already in correct format
        : pipelineResult; // Normal flow structure

    return NextResponse.json({
      success: true,
      pipeline: normalizedPipeline,
      user_message: message,
      message: `Action '${
        normalizedPipeline.action || pipelineResult.action
      }' processed successfully`,
    });
  } catch (error) {
    console.error("Pipeline error:", error);
    return NextResponse.json(
      {
        error: "Pipeline processing failed",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
