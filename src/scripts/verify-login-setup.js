/**
 * Script to verify login setup and check password formats in database
 * Usage: node src/scripts/verify-login-setup.js [email]
 *
 * This will:
 * 1. Check all users or a specific user's password format
 * 2. Verify password format matches login expectations
 * 3. Show which users need password fixes
 * 4. Provide fix commands
 */

import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { createClient } from "@supabase/supabase-js";
import * as crypto from "crypto";

// Load environment variables - try both .env and .env.local
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envLocalPath = resolve(__dirname, "../../.env.local");
const envPath = resolve(__dirname, "../../.env");

// Try .env.local first, then .env
let envLoaded = dotenv.config({ path: envLocalPath });
if (envLoaded.error) {
  envLoaded = dotenv.config({ path: envPath });
}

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

async function verifyLoginSetup() {
  try {
    console.log("\n🔍 Verifying Login Setup\n");
    console.log("=".repeat(60));

    // Build query
    let query = supabase
      .from("users")
      .select("user_id, email, username, role, password_hash")
      .order("email");

    if (email) {
      query = query.eq("email", email.toLowerCase().trim());
      console.log(`📧 Checking user: ${email}\n`);
    } else {
      console.log("📋 Checking all users in database\n");
    }

    const { data: users, error } = await query;

    if (error) {
      console.error("❌ Error fetching users:", error);
      return;
    }

    if (!users || users.length === 0) {
      console.log("⚠️  No users found");
      if (email) {
        console.log(`   Email: ${email}`);
      }
      return;
    }

    console.log(`✅ Found ${users.length} user(s)\n`);

    let issuesFound = 0;
    let usersNeedingFix = [];

    for (const user of users) {
      console.log(`\n👤 User: ${user.email || user.username || user.user_id}`);
      console.log(`   ID: ${user.user_id}`);
      console.log(`   Role: ${user.role || "N/A"}`);

      const passwordHash = user.password_hash;

      if (!passwordHash || passwordHash.trim() === "") {
        console.log(`   ❌ Password: NOT SET`);
        issuesFound++;
        usersNeedingFix.push({
          ...user,
          issue: "no_password",
          fix: `node src/scripts/fix-user-password.js "${user.email}" "NewPassword123"`,
        });
        continue;
      }

      const trimmedHash = String(passwordHash).trim();
      const hashLength = trimmedHash.length;

      // Check if it's a valid SHA-256 hash (64 hex characters)
      const isSHA256Hash =
        hashLength === 64 && /^[a-fA-F0-9]+$/.test(trimmedHash);

      // Check if it's plain text (less than 64 chars or contains non-hex)
      const isPlainText = !isSHA256Hash;

      console.log(`   Password Hash Length: ${hashLength}`);
      console.log(
        `   Password Format: ${
          isSHA256Hash ? "✅ SHA-256 Hash" : "⚠️  Plain Text"
        }`
      );
      console.log(`   Preview: ${trimmedHash.substring(0, 20)}...`);

      if (isPlainText) {
        console.log(
          `   ⚠️  WARNING: Password stored as plain text (not secure)`
        );
        issuesFound++;
        usersNeedingFix.push({
          ...user,
          issue: "plain_text",
          fix: `node src/scripts/fix-user-password.js "${user.email}" "NewPassword123"`,
        });
      } else {
        console.log(`   ✅ Password format is correct (SHA-256 hash)`);
      }

      // Test login logic
      console.log(`   Testing login logic...`);
      const testPassword = "test123";
      const testHash = crypto
        .createHash("sha256")
        .update(testPassword)
        .digest("hex");

      if (isSHA256Hash) {
        // Login will compare: storedHash.toLowerCase() === hashedPassword.toLowerCase()
        const storedLower = trimmedHash.toLowerCase();
        const testLower = testHash.toLowerCase();
        const wouldMatch = storedLower === testLower;
        console.log(
          `   Login test: ${
            wouldMatch ? "✅ Would match" : "❌ Would not match"
          } (for test password)`
        );
      } else {
        // Login will compare: storedHash === password || storedHash.toLowerCase() === password.toLowerCase()
        const wouldMatch =
          trimmedHash === testPassword ||
          trimmedHash.toLowerCase() === testPassword.toLowerCase();
        console.log(
          `   Login test: ${
            wouldMatch ? "✅ Would match" : "❌ Would not match"
          } (for test password)`
        );
      }
    }

    // Summary
    console.log("\n" + "=".repeat(60));
    console.log("\n📊 Summary:\n");
    console.log(`   Total users checked: ${users.length}`);
    console.log(`   Issues found: ${issuesFound}`);
    console.log(`   Users with correct format: ${users.length - issuesFound}`);

    if (usersNeedingFix.length > 0) {
      console.log("\n⚠️  Users needing password fix:\n");
      usersNeedingFix.forEach((user, index) => {
        console.log(`${index + 1}. ${user.email || user.username}`);
        console.log(
          `   Issue: ${
            user.issue === "no_password"
              ? "No password set"
              : "Plain text password"
          }`
        );
        console.log(`   Fix: ${user.fix}\n`);
      });

      console.log("\n💡 To fix all users, run the commands above.");
      console.log("   Or use the password reset feature in the UI.\n");
    } else {
      console.log("\n✅ All users have correct password format!\n");
    }

    // Login compatibility check
    console.log("=".repeat(60));
    console.log("\n🔐 Login Compatibility Check:\n");
    console.log("The login system supports:");
    console.log("  ✅ SHA-256 hash (64 hex characters) - RECOMMENDED");
    console.log("  ⚠️  Plain text - Works but NOT SECURE");
    console.log("\nLogin comparison logic:");
    console.log("  • For SHA-256: Compares hashes (case-insensitive)");
    console.log(
      "  • For plain text: Compares directly (case-sensitive + case-insensitive fallback)"
    );
    console.log("\n");
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

verifyLoginSetup();
