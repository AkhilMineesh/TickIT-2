"use server";

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const supabaseUrl =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const USERS_TABLE = process.env.SUPABASE_USERS_TABLE || "users";
const ROLE_COLUMN = process.env.SUPABASE_ROLE_COLUMN || "role";
const PASSWORD_COLUMN = process.env.SUPABASE_PASSWORD_COLUMN || "password";
const EMAIL_COLUMN = process.env.SUPABASE_EMAIL_COLUMN || "email";

if (!supabaseUrl) {
  console.warn("Missing Supabase URL for auth API route.");
}
if (!supabaseServiceKey) {
  console.warn("Missing Supabase service role key for auth API route.");
}

const supabaseServer =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

export async function POST(request) {
  if (!supabaseServer) {
    return NextResponse.json(
      { success: false, error: "Server-side Supabase client not configured." },
      { status: 500 }
    );
  }

  const body = await request.json();
  const email = body?.email?.toString().trim().toLowerCase();
  const password = body?.password?.toString();

  if (!email || !password) {
    return NextResponse.json(
      { success: false, error: "Email and password are required." },
      { status: 400 }
    );
  }

  try {
    const { data, error } = await supabaseServer
      .from(USERS_TABLE)
      .select(`id, ${ROLE_COLUMN}, ${PASSWORD_COLUMN}, ${EMAIL_COLUMN}`)
      .eq(EMAIL_COLUMN, email)
      .maybeSingle();

    if (error) {
      console.error("Supabase query error:", error);
      return NextResponse.json(
        { success: false, error: "Unable to verify credentials." },
        { status: 500 }
      );
    }

    // Hash the password for comparison (using SHA-256 to match password reset)
    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

    if (!data || data[PASSWORD_COLUMN] !== hashedPassword) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      role: data[ROLE_COLUMN],
    });
  } catch (err) {
    console.error("Auth API error:", err);
    return NextResponse.json(
      { success: false, error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
