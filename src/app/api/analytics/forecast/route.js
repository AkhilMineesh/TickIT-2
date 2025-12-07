import { NextResponse } from "next/server";
import { predictiveAnalytics } from "@/services/predictive-analytics.service";

/**
 * GET /api/analytics/forecast?days=7
 * Get ticket volume forecast
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get("days") || "7");

    if (days < 1 || days > 30) {
      return NextResponse.json(
        { error: "Days must be between 1 and 30" },
        { status: 400 }
      );
    }

    const forecast = await predictiveAnalytics.forecastVolume(days);

    return NextResponse.json({
      success: true,
      forecast,
    });
  } catch (error) {
    console.error("Error getting forecast:", error);
    return NextResponse.json(
      {
        error: "Failed to get forecast",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
