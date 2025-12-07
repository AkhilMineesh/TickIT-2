import { NextResponse } from "next/server";

/**
 * Azure Speech Services Proxy API
 * This API route acts as a proxy to avoid CORS issues when calling Azure Speech Services from the browser.
 */
export async function POST(request) {
  try {
    const formData = await request.formData();
    const audioBlob = formData.get("audio");
    const language = formData.get("language") || "en-US";
    const subscriptionKey = process.env.NEXT_PUBLIC_AZURE_SPEECH_KEY;
    const region = process.env.NEXT_PUBLIC_AZURE_SPEECH_REGION;
    const endpoint = process.env.NEXT_PUBLIC_AZURE_SPEECH_ENDPOINT;

    if (!subscriptionKey || (!region && !endpoint)) {
      return NextResponse.json(
        {
          error: "Azure Speech Services not configured",
          details:
            "Missing NEXT_PUBLIC_AZURE_SPEECH_KEY or NEXT_PUBLIC_AZURE_SPEECH_REGION/ENDPOINT",
        },
        { status: 500 }
      );
    }

    if (!audioBlob) {
      return NextResponse.json(
        { error: "Audio data is required" },
        { status: 400 }
      );
    }

    // Convert FormData blob to buffer
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);

    // Determine content type from blob
    // CRITICAL: Azure Speech REST API REQUIRES WAV/PCM format (16kHz, 16-bit, mono)
    // WebM/OGG are NOT properly supported - Azure may accept but won't recognize speech
    let contentType = audioBlob.type || "audio/wav";
    const isWebM = contentType.includes("webm") || contentType.includes("ogg");

    if (isWebM) {
      console.warn("⚠️ Azure Speech Proxy: WebM/OGG format detected.");
      console.warn(
        "⚠️ Azure Speech REST API requires WAV/PCM format (16kHz, 16-bit, mono) for proper recognition."
      );
      console.warn(
        "⚠️ WebM audio will be sent but may not be recognized properly."
      );
      console.warn(
        "⚠️ SOLUTION: Audio format conversion to WAV/PCM is required for reliable recognition."
      );

      // Force WAV content-type - Azure might handle the conversion
      // But this is not guaranteed to work
      contentType = "audio/wav; codecs=pcma";
    }

    // Build Azure Speech REST API URL
    // For file-based speech recognition, use the speech-to-text endpoint (not conversation)
    // Conversation endpoint is for streaming, speech-to-text is for file uploads
    let restUrl;
    if (endpoint) {
      // Clean endpoint - remove trailing slash and ensure it doesn't have double https://
      let cleanEndpoint = endpoint.trim().replace(/\/$/, "");

      // Remove https:// if present (we'll add it back)
      cleanEndpoint = cleanEndpoint.replace(/^https?:\/\//, "");

      // Use speech-to-text endpoint for file recognition
      restUrl = `https://${cleanEndpoint}/speech/recognition/dictation/cognitiveservices/v1?language=${language}&format=detailed`;
    } else if (region) {
      // Use region-based URL (standard format)
      // Remove any https:// prefix if accidentally included
      const cleanRegion = region
        .replace(/^https?:\/\//, "")
        .replace(/\.stt\.speech\.microsoft\.com.*$/, "");
      // Try dictation endpoint instead of conversation (better for file uploads)
      restUrl = `https://${cleanRegion}.stt.speech.microsoft.com/speech/recognition/dictation/cognitiveservices/v1?language=${language}&format=detailed`;
    } else {
      throw new Error("Either endpoint or region must be provided");
    }

    console.log("🔄 Azure Speech Proxy: Constructed URL:", restUrl);

    console.log("🔄 Azure Speech Proxy: Forwarding request to:", restUrl);
    console.log("🔄 Azure Speech Proxy: Language:", language);
    console.log(
      "🔄 Azure Speech Proxy: Audio size:",
      audioBuffer.length,
      "bytes"
    );
    console.log("🔄 Azure Speech Proxy: Content-Type:", contentType);

    // Forward request to Azure Speech Services
    // Note: Azure Speech REST API may require specific formats depending on region
    // For webm/ogg, we might need to use a different endpoint or convert the format
    const response = await fetch(restUrl, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": subscriptionKey,
        "Content-Type": contentType,
        Accept: "application/json",
      },
      body: audioBuffer,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Azure Speech API error:", response.status);
      console.error("❌ Azure Speech API error details:", errorText);

      // Try to parse error as JSON, fallback to text
      let errorDetails = errorText;
      try {
        const errorJson = JSON.parse(errorText);
        errorDetails =
          errorJson.error?.message || errorJson.message || errorText;
      } catch (e) {
        // Not JSON, use as-is
      }

      // Provide helpful error message for format issues
      if (
        response.status === 400 ||
        response.status === 415 ||
        response.status === 500
      ) {
        if (contentType.includes("webm") || contentType.includes("ogg")) {
          errorDetails =
            errorDetails ||
            "Audio format not supported. Azure Speech REST API conversation endpoint requires WAV/PCM format (16kHz, 16-bit, mono). WebM/OGG formats are not supported. Audio format conversion is required.";
        } else if (response.status === 500 && !errorDetails) {
          errorDetails =
            "Azure Speech API returned a 500 error. This may indicate an unsupported audio format, invalid credentials, or service configuration issue.";
        }
      }

      return NextResponse.json(
        {
          error: "Azure Speech API error",
          status: response.status,
          details: errorDetails || "Unknown error from Azure Speech API",
          contentType: contentType,
          suggestion:
            contentType.includes("webm") || contentType.includes("ogg")
              ? "Azure Speech REST API typically requires WAV/PCM format. Consider converting audio format."
              : null,
        },
        { status: response.status }
      );
    }

    const result = await response.json();
    console.log("✅ Azure Speech Proxy: Success:", result.RecognitionStatus);
    console.log("✅ Azure Speech Proxy: Response structure:", {
      RecognitionStatus: result.RecognitionStatus,
      DisplayText: result.DisplayText,
      Text: result.Text,
      NBest: result.NBest,
      Offset: result.Offset,
      Duration: result.Duration,
      allKeys: Object.keys(result),
    });

    // Azure Speech API may return text in NBest array when DisplayText is empty
    // Extract text from NBest if available
    if (
      result.RecognitionStatus === "Success" &&
      !result.DisplayText &&
      result.NBest &&
      result.NBest.length > 0
    ) {
      // Use the first (best) result from NBest
      const bestResult = result.NBest[0];
      console.log(
        "✅ Azure Speech Proxy: NBest[0] structure:",
        JSON.stringify(bestResult, null, 2)
      );
      console.log(
        "✅ Azure Speech Proxy: NBest[0] keys:",
        Object.keys(bestResult)
      );

      // Check if there's a Words array to reconstruct text from
      if (
        bestResult.Words &&
        Array.isArray(bestResult.Words) &&
        bestResult.Words.length > 0
      ) {
        console.log(
          "✅ Azure Speech Proxy: Found Words array with",
          bestResult.Words.length,
          "words"
        );
        const reconstructedText = bestResult.Words.map(
          (w) => w.Word || w.word || w.text || ""
        )
          .filter((w) => w)
          .join(" ");
        console.log(
          "✅ Azure Speech Proxy: Reconstructed text from Words:",
          reconstructedText
        );
        result.DisplayText = reconstructedText || result.DisplayText;
      }

      // Try different possible fields in NBest result (Azure Speech API uses various field names)
      if (!result.DisplayText) {
        result.DisplayText =
          bestResult.Display ||
          bestResult.Text ||
          bestResult.Lexical ||
          bestResult.ITN || // Inverse Text Normalization
          bestResult.MaskedITN ||
          "";
      }

      console.log(
        "✅ Azure Speech Proxy: Final extracted text:",
        result.DisplayText
      );

      if (!result.DisplayText) {
        console.warn(
          "⚠️ Azure Speech Proxy: Could not extract text from NBest. Full NBest[0]:",
          JSON.stringify(bestResult, null, 2)
        );
        console.warn(
          "⚠️ ISSUE IDENTIFIED: Azure processed the audio but returned empty recognition results."
        );
        console.warn("⚠️ Most likely causes:");
        console.warn(
          "   1. Audio format issue: WebM/OGG format may be accepted but not properly decoded"
        );
        console.warn(
          "   2. Audio quality: Volume too low, too much noise, or no clear speech detected"
        );
        console.warn(
          "   3. Solution needed: Convert audio to WAV/PCM format (16kHz, 16-bit, mono) before sending"
        );
      }
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("❌ Azure Speech Proxy error:", error);
    return NextResponse.json(
      {
        error: "Failed to process speech recognition",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
