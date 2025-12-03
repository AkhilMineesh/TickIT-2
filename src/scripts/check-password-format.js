/**
 * Script to check password format for a user
 * Usage: node src/scripts/check-password-format.js <email>
 */

import { createClient } from "@supabase/supabase-js";
import * as crypto from "crypto";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Missing Supabase environment variables");
  console.error(
    "Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const email = process.argv[2];

if (!email) {
  console.error("❌ Usage: node src/scripts/check-password-format.js <email>");
  process.exit(1);
}

async function checkPasswordFormat() {
  try {
    const normalizedEmail = email.trim().toLowerCase();

    console.log(`\n🔍 Checking password format for: ${normalizedEmail}\n`);

    const { data: user, error } = await supabase
      .from("users")
      .select("user_id, email, password_hash, role")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (error) {
      console.error("❌ Error fetching user:", error);
      return;
    }

    if (!user) {
      console.error("❌ User not found");
      return;
    }

    console.log("✅ User found:");
    console.log(`   User ID: ${user.user_id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   Has password_hash: ${!!user.password_hash}`);

    if (!user.password_hash) {
      console.log("\n⚠️  No password_hash set. User needs to reset password.");
      return;
    }

    const storedHash = String(user.password_hash).trim();
    const hashLength = storedHash.length;
    const isHash = hashLength === 64 && /^[a-f0-9]+$/i.test(storedHash);

    console.log(`\n📊 Password Analysis:`);
    console.log(`   Length: ${hashLength} characters`);
    console.log(`   Type: ${isHash ? "SHA-256 Hash" : "Plain Text"}`);
    console.log(`   Preview (first 20): ${storedHash.substring(0, 20)}...`);

    if (isHash) {
      console.log(`\n✅ Password is stored as SHA-256 hash`);
      console.log(`   When logging in, the system will:`);
      console.log(`   1. Hash your input password with SHA-256`);
      console.log(`   2. Compare the hashes (case-insensitive)`);
    } else {
      console.log(`\n⚠️  Password is stored as plain text`);
      console.log(`   When logging in, the system will:`);
      console.log(`   1. Compare plain text directly (case-sensitive)`);
      console.log(`   2. Also try case-insensitive comparison`);
    }

    // Test with a sample password
    const testPassword = "test123";
    const testHash = crypto
      .createHash("sha256")
      .update(testPassword)
      .digest("hex");

    console.log(`\n🧪 Test Comparison:`);
    console.log(`   Test password: "${testPassword}"`);
    console.log(`   Test hash: ${testHash.substring(0, 20)}...`);

    if (isHash) {
      const matches = storedHash.toLowerCase() === testHash.toLowerCase();
      console.log(`   Match: ${matches ? "✅ YES" : "❌ NO"}`);
    } else {
      const matches =
        storedHash === testPassword ||
        storedHash.toLowerCase() === testPassword.toLowerCase();
      console.log(`   Match: ${matches ? "✅ YES" : "❌ NO"}`);
    }

    console.log(`\n💡 To fix login issues:`);
    console.log(`   1. If password is plain text, consider resetting it`);
    console.log(`   2. Use the password reset feature to set a new password`);
    console.log(
      `   3. Or manually update in database (see LOGIN_TROUBLESHOOTING.md)`
    );
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

checkPasswordFormat();
