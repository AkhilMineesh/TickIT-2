import { NextResponse } from "next/server";
import { processUserRequest } from "@/services/pipeline.service";

export async function POST(request) {
  try {
    const { message, user_email, skip_kb_search, language } =
      await request.json();

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Execute the 4-part pipeline (now includes general/self-service)
    // Pass 'chat' as source, user_email, skipKB flag, and language preference
    // skip_kb_search is set to true when user clicks "I still need help" after viewing KB articles
    const pipelineResult = await processUserRequest(
      message,
      "chat",
      user_email || null,
      skip_kb_search || false,
      language || "en" // Pass language parameter for multi-language support
    );

    // Check if rate limited
    if (pipelineResult.action === "rate_limited") {
      return NextResponse.json(
        {
          success: false,
          pipeline: pipelineResult,
          user_message: message,
          error: pipelineResult.message || "Rate limit exceeded",
        },
        { status: 429 }
      ); // 429 Too Many Requests
    }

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
