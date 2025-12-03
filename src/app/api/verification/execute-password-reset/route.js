import { NextResponse } from "next/server";
import { verificationService } from "@/services/verification.service";
import { actionExecutor } from "@/services/action-executor.service";
import { createClient } from "@supabase/supabase-js";

// Note: The export is 'actionExecutor', not 'actionExecutorService'

// Lazy initialization of Supabase client
function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase environment variables not configured. Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY"
    );
  }
  return createClient(url, key);
}

/**
 * POST /api/verification/execute-password-reset
 * Verify code and execute password reset
 *
 * Body:
 * - user_id: User ID
 * - code: Verification code (6 digits)
 * - username: Username (optional, if not provided, will use email from user_id)
 * - email: Email (optional, if not provided, will use email from user_id)
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { user_id, code, username, email } = body;

    console.log("🔐 /api/verification/execute-password-reset called");
    console.log("   user_id:", user_id);
    console.log("   code provided:", code ? "YES" : "NO");
    console.log("   code length:", code?.length);

    if (!user_id || !code) {
      console.log("❌ Missing user_id or code - returning error");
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

    // Get user info
    const supabase = getSupabaseClient();
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("user_id, email, username, full_name")
      .eq("user_id", user_id)
      .maybeSingle();

    if (userError || !user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Verify the code first
    console.log(`🔍 Verifying code for user ${user_id}...`);
    const verifyResult = await verificationService.verifyCode(
      user_id,
      code,
      "password_reset"
    );

    if (!verifyResult.verified) {
      console.log(`❌ Code verification failed: ${verifyResult.error}`);
      return NextResponse.json(
        {
          success: false,
          error: verifyResult.error || "Invalid verification code",
        },
        { status: 400 }
      );
    }

    // Code verified! Now execute password reset
    // Note: Code is already verified and deleted, so we skip verification in executePasswordReset
    console.log(
      `✅ Code verified for user ${user_id}, executing password reset...`
    );

    const resetResult = await actionExecutor.executePasswordReset(
      {
        username: username || user.username,
        email: email || user.email,
        verificationCode: code, // Pass the code (but it's already verified, so will be skipped)
      },
      {
        requireVerification: false, // Skip verification since we already verified it
        skipVerification: true, // Additional flag to skip verification check
      }
    );

    if (resetResult.success) {
      return NextResponse.json({
        success: true,
        verified: true,
        passwordReset: true,
        message: resetResult.message || "Password reset successfully",
        user: resetResult.user,
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          verified: true, // Code was verified
          passwordReset: false,
          error: resetResult.error || "Failed to reset password",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in execute password reset API:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to execute password reset",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
