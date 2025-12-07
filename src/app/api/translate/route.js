import { NextResponse } from "next/server";
import { azureTranslator } from "@/services/azure-translator.service";

/**
 * Translation API Endpoint
 * Provides translation services using Azure Translator
 *
 * POST /api/translate
 * Body: {
 *   text: string,
 *   targetLanguage: string,
 *   sourceLanguage?: string (optional, auto-detect if not provided)
 * }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { text, targetLanguage, sourceLanguage } = body;

    // Validate input
    if (!text) {
      return NextResponse.json(
        { error: "Text to translate is required" },
        { status: 400 }
      );
    }

    if (!targetLanguage) {
      return NextResponse.json(
        { error: "Target language is required" },
        { status: 400 }
      );
    }

    // Check if Azure Translator is configured
    if (!azureTranslator.isConfigured()) {
      return NextResponse.json(
        {
          error: "Azure Translator is not configured",
          details:
            "Please set AZURE_TRANSLATOR_KEY and AZURE_TRANSLATOR_REGION/ENDPOINT in .env",
        },
        { status: 500 }
      );
    }

    // Translate text
    const result = await azureTranslator.translate(
      text,
      targetLanguage,
      sourceLanguage
    );

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Translation API error:", error);
    return NextResponse.json(
      {
        error: "Translation failed",
        details: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * Batch Translation Endpoint
 *
 * POST /api/translate/batch
 * Body: {
 *   texts: string[],
 *   targetLanguage: string,
 *   sourceLanguage?: string
 * }
 */
export async function PUT(request) {
  try {
    const body = await request.json();
    const { texts, targetLanguage, sourceLanguage } = body;

    // Validate input
    if (!texts || !Array.isArray(texts) || texts.length === 0) {
      return NextResponse.json(
        { error: "Texts array is required and must not be empty" },
        { status: 400 }
      );
    }

    if (!targetLanguage) {
      return NextResponse.json(
        { error: "Target language is required" },
        { status: 400 }
      );
    }

    // Check if Azure Translator is configured
    if (!azureTranslator.isConfigured()) {
      return NextResponse.json(
        {
          error: "Azure Translator is not configured",
          details:
            "Please set AZURE_TRANSLATOR_KEY and AZURE_TRANSLATOR_REGION/ENDPOINT in .env",
        },
        { status: 500 }
      );
    }

    // Translate texts
    const results = await azureTranslator.translateBatch(
      texts,
      targetLanguage,
      sourceLanguage
    );

    return NextResponse.json({
      success: true,
      results,
    });
  } catch (error) {
    console.error("Batch translation API error:", error);
    return NextResponse.json(
      {
        error: "Batch translation failed",
        details: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * Language Detection Endpoint
 *
 * POST /api/translate/detect
 * Body: {
 *   text: string
 * }
 */
export async function PATCH(request) {
  try {
    const body = await request.json();
    const { text } = body;

    // Validate input
    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    // Check if Azure Translator is configured
    if (!azureTranslator.isConfigured()) {
      return NextResponse.json(
        {
          error: "Azure Translator is not configured",
          details:
            "Please set AZURE_TRANSLATOR_KEY and AZURE_TRANSLATOR_REGION/ENDPOINT in .env",
        },
        { status: 500 }
      );
    }

    // Detect language
    const result = await azureTranslator.detectLanguage(text);

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Language detection API error:", error);
    return NextResponse.json(
      {
        error: "Language detection failed",
        details: error.message,
      },
      { status: 500 }
    );
  }
}

