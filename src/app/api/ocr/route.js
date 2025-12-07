// This API route is kept for future server-side OCR implementation
// Currently, OCR is performed client-side to avoid Tesseract.js worker issues in Next.js
import { NextResponse } from "next/server";

export async function POST(request) {
  return NextResponse.json(
    {
      error:
        "OCR is currently performed client-side. Please use the client-side implementation.",
    },
    { status: 501 }
  );
}
