import { NextResponse } from "next/server";
import { csatService } from "@/services/csat.service";

/**
 * GET /api/csat/metrics?start=xxx&end=xxx&team_id=xxx
 * Get CSAT metrics for a time period
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const startParam = searchParams.get("start");
    const endParam = searchParams.get("end");
    const teamIdParam = searchParams.get("team_id");

    // Default to last 30 days if not specified
    const endDate = endParam ? new Date(endParam) : new Date();
    const startDate = startParam
      ? new Date(startParam)
      : new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    const teamId = teamIdParam ? parseInt(teamIdParam) : null;

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid date format. Use ISO 8601 format." },
        { status: 400 }
      );
    }

    if (startDate > endDate) {
      return NextResponse.json(
        { error: "Start date must be before end date" },
        { status: 400 }
      );
    }

    const metrics = await csatService.getMetrics(startDate, endDate, teamId);

    return NextResponse.json({
      success: true,
      metrics,
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
        team_id: teamId,
      },
    });
  } catch (error) {
    console.error("Error getting CSAT metrics:", error);
    return NextResponse.json(
      {
        error: "Failed to get metrics",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
