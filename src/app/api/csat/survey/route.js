import { NextResponse } from "next/server";
import { csatService } from "@/services/csat.service";

/**
 * POST /api/csat/survey
 * Submit a CSAT survey response
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { survey_id, rating, feedback_text, nps_score } = body;

    if (!survey_id || !rating) {
      return NextResponse.json(
        { error: "survey_id and rating are required" },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "rating must be between 1 and 5" },
        { status: 400 }
      );
    }

    const result = await csatService.submitSurvey(
      survey_id,
      rating,
      feedback_text || null,
      nps_score || null
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to submit survey" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      survey: result.survey,
      message: result.message,
    });
  } catch (error) {
    console.error("Error in CSAT survey API:", error);
    return NextResponse.json(
      {
        error: "Failed to submit survey",
        details: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/csat/survey?id=xxx
 * Get survey by ID
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const surveyId = searchParams.get("id");

    if (!surveyId) {
      return NextResponse.json(
        { error: "survey id is required" },
        { status: 400 }
      );
    }

    const survey = await csatService.getSurvey(parseInt(surveyId));

    if (!survey) {
      return NextResponse.json({ error: "Survey not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      survey,
    });
  } catch (error) {
    console.error("Error getting CSAT survey:", error);
    return NextResponse.json(
      {
        error: "Failed to get survey",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
