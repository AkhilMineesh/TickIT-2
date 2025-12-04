import { NextResponse } from "next/server";
import { verificationService } from "@/services/verification.service";

/**
 * POST /api/verification/verify
 * Verify a verification code
 *
 * Body:
 * - user_id: User ID
 * - code: Verification code (6 digits)
 * - action: Action being verified (default: "password_reset")
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { user_id, code, action = "password_reset" } = body;

    if (!user_id || !code) {
      return NextResponse.json(
        { error: "user_id and code are required" },
        { status: 400 }
      );
    }

    if (code.length !== 6 || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Code must be 6 digits" },
        { status: 400 }
      );
    }

    const result = await verificationService.verifyCode(user_id, code, action);

    if (result.verified) {
      return NextResponse.json({
        success: true,
        verified: true,
        message: result.message || "Code verified successfully",
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: result.error || "Invalid verification code",
        },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Error in verification API:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to verify code",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
