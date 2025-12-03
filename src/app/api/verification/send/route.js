import { NextResponse } from "next/server";
import { verificationService } from "@/services/verification.service";
import { createClient } from "@supabase/supabase-js";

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
 * POST /api/verification/send
 * Send verification code to user
 *
 * Body:
 * - user_id: User ID (or email/username)
 * - action: Action being verified (default: "password_reset")
 * - method: Preferred method "email" or "sms" (default: "email")
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      user_id,
      email,
      username,
      action = "password_reset",
      method = "email",
    } = body;

    // Get user from database
    const supabase = getSupabaseClient();
    let user = null;
    if (user_id) {
      const { data } = await supabase
        .from("users")
        .select("user_id, email, phone_number, full_name, username")
        .eq("user_id", user_id)
        .maybeSingle();
      user = data;
    } else if (email) {
      const { data } = await supabase
        .from("users")
        .select("user_id, email, phone_number, full_name, username")
        .eq("email", email)
        .maybeSingle();
      user = data;
    } else if (username) {
      const { data } = await supabase
        .from("users")
        .select("user_id, email, phone_number, full_name, username")
        .eq("username", username)
        .maybeSingle();
      user = data;
    }

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const result = await verificationService.initiateVerification(
      user,
      action,
      method
    );

    if (result.success) {
      return NextResponse.json({
        success: true,
        method: result.method,
        expiresAt: result.expiresAt,
        message: result.message,
        // In production, don't return the code
        // code: result.code, // Only for testing
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: result.error || "Failed to send verification code",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in send verification API:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to send verification code",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
