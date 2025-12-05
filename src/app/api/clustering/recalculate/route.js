/**
 * API Route: Recalculate All Clusters
 * 
 * This endpoint recalculates clusters for all users.
 * Should be called periodically (e.g., weekly) via cron job or scheduled task.
 * 
 * Usage:
 * - GET /api/clustering/recalculate - Recalculate all clusters
 * - POST /api/clustering/recalculate - Recalculate all clusters (with auth)
 */

import { NextResponse } from "next/server";
import { recalculateAllClusters } from "@/lib/clusteringService";

export async function GET(request) {
  try {
    // Optional: Add authentication check
    // const authHeader = request.headers.get("authorization");
    // if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    //   return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    // }

    console.log("Starting cluster recalculation...");
    const updatedCount = await recalculateAllClusters();

    return NextResponse.json({
      success: true,
      message: `Successfully recalculated clusters for ${updatedCount} users`,
      updatedUsers: updatedCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error recalculating clusters:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to recalculate clusters",
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  // Same as GET, but allows authentication via body
  return GET(request);
}






