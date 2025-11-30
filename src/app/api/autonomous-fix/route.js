import { NextResponse } from "next/server";
import { ticketDuplicateResolver } from "@/services/ticket-duplicate-resolver.service";

/**
 * POST /api/autonomous-fix
 * Autonomous problem solver - handles both code fixes and ticket operations
 * 
 * Body:
 * - description: User's description of the issue to fix
 * - options: Optional configuration
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { description, options = {} } = body;

    if (!description || typeof description !== "string") {
      return NextResponse.json(
        { error: "Description is required" },
        { status: 400 }
      );
    }

    const descriptionLower = description.toLowerCase();

    // Route to ticket duplicate resolver if it's a duplicate-related request
    if (
      descriptionLower.includes("duplicate") ||
      descriptionLower.includes("merge") ||
      descriptionLower.includes("find same tickets") ||
      descriptionLower.includes("merge duplicate tickets")
    ) {
      console.log("🎫 Routing to duplicate ticket resolver...");
      
      const result = await ticketDuplicateResolver.findAndMergeDuplicates({
        timeWindow: options.timeWindow || 7,
        similarityThreshold: options.similarityThreshold || 0.85,
        autoMerge: options.autoMerge !== false, // Default to true
      });

      return NextResponse.json({
        success: result.success,
        message: result.message,
        duplicates: result.duplicates || [],
        merged: result.merged || [],
        summary: result.summary || {
          groupsFound: result.duplicates?.length || 0,
          ticketsMerged: result.merged?.length || 0,
          ticketsAffected: 0,
        },
        userRequest: description,
        ticketTask: true,
      });
    }

    // For other tasks, you can add more routing here
    return NextResponse.json(
      {
        success: false,
        error: `Unknown task type. Supported tasks: duplicate ticket resolution`,
      },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error in autonomous-fix API:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process request",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
