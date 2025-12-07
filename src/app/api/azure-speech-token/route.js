import { NextResponse } from "next/server";

/**
 * Azure Speech Token Endpoint
 * Generates an access token for Azure Speech Services
 * Required for browser-based Azure Speech SDK authentication
 */
export async function GET(request) {
  try {
    const subscriptionKey = process.env.NEXT_PUBLIC_AZURE_SPEECH_KEY;
    const region = process.env.NEXT_PUBLIC_AZURE_SPEECH_REGION;

    if (!subscriptionKey) {
      return NextResponse.json(
        { error: "Azure Speech key not configured" },
        { status: 500 }
      );
    }

    if (!region) {
      return NextResponse.json(
        { error: "Azure Speech region not configured" },
        { status: 500 }
      );
    }

    // Clean region - remove any https:// prefix or domain suffixes
    let cleanRegion = region.trim();
    cleanRegion = cleanRegion.replace(/^https?:\/\//, ""); // Remove https:// if present
    cleanRegion = cleanRegion.replace(/\.api\.cognitive\.microsoft\.com.*$/, ""); // Remove domain if present
    cleanRegion = cleanRegion.replace(/\.stt\.speech\.microsoft\.com.*$/, ""); // Remove speech domain if present

    // Azure Speech token endpoint
    const tokenUrl = `https://${cleanRegion}.api.cognitive.microsoft.com/sts/v1.0/issueToken`;

    console.log("🔄 Azure Speech Token: Fetching token from:", tokenUrl);
    console.log("🔄 Azure Speech Token: Cleaned region:", cleanRegion);

    // Request token from Azure
    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": subscriptionKey,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Azure Speech Token API error:", {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });

      return NextResponse.json(
        {
          error: `Failed to get token: ${response.status} ${response.statusText}`,
          details: errorText,
        },
        { status: response.status }
      );
    }

    const token = await response.text();

    if (!token || token.trim().length === 0) {
      console.error("❌ Azure Speech Token: Empty token received");
      return NextResponse.json(
        { error: "Received empty token from Azure" },
        { status: 500 }
      );
    }

    console.log("✅ Azure Speech Token: Token generated successfully");

    // Return token with cleaned region and CORS headers
    return NextResponse.json(
      { token, region: cleanRegion },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      }
    );
  } catch (error) {
    console.error("❌ Azure Speech Token: Error:", error);
    return NextResponse.json(
      {
        error: "Failed to generate token",
        details: error.message,
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
