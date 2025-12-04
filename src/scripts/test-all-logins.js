/**
 * Test login for all users in the database
 * Verifies that all users can login with their passwords
 * Usage: node src/scripts/test-all-logins.js [password]
 */

import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { createClient } from "@supabase/supabase-js";
import * as crypto from "crypto";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envLocalPath = resolve(__dirname, "../../.env.local");
const envPath = resolve(__dirname, "../../.env");

let envLoaded = dotenv.config({ path: envLocalPath });
if (envLoaded.error) {
  envLoaded = dotenv.config({ path: envPath });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Missing Supabase environment variables");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const testPassword = process.argv[2] || "Test@123";

async function testAllLogins() {
  try {
    console.log("\n🔐 Testing Login for All Users\n");
    console.log("=".repeat(70));
    console.log(`Test Password: "${testPassword}"\n`);

    // Get all users
    const { data: users, error } = await supabase
      .from("users")
      .select("user_id, email, username, role, password_hash")
      .order("email");

    if (error) {
      console.error("❌ Error fetching users:", error);
      return;
    }

    if (!users || users.length === 0) {
      console.log("⚠️  No users found");
      return;
    }

    console.log(`📋 Testing ${users.length} user(s)\n`);

    let working = 0;
    let failing = 0;
    const failures = [];

    // Hash the test password (same way login form does)
    const hashedPassword = crypto
      .createHash("sha256")
      .update(testPassword)
      .digest("hex")
      .toLowerCase();

    for (const user of users) {
      const email = user.email || user.username || user.user_id;
      const storedHash = String(user.password_hash || "").trim();

      if (!storedHash || storedHash === "") {
        console.log(`❌ ${email}: NO PASSWORD SET`);
        failing++;
        failures.push({ email, reason: "No password set" });
        continue;
      }

      const storedHashLower = storedHash.toLowerCase();
      const isSHA256Hash =
        storedHash.length === 64 && /^[a-f0-9]+$/i.test(storedHash);

      let willWork = false;

      if (isSHA256Hash) {
        // Compare hashes (case-insensitive)
        willWork = storedHashLower === hashedPassword;
      } else {
        // Plain text comparison
        willWork =
          storedHash === testPassword ||
          storedHash.toLowerCase() === testPassword.toLowerCase() ||
          storedHash.trim() === testPassword.trim();
      }

      if (willWork) {
        console.log(`✅ ${email} (${user.role || "N/A"}): Login will WORK`);
        working++;
      } else {
        console.log(`❌ ${email} (${user.role || "N/A"}): Login will FAIL`);
        console.log(
          `   Stored: ${storedHash.substring(0, 20)}... (${
            storedHash.length
          } chars)`
        );
        console.log(
          `   Expected: ${hashedPassword.substring(0, 20)}... (64 chars)`
        );
        failing++;
        failures.push({
          email,
          role: user.role,
          reason: isSHA256Hash ? "Hash mismatch" : "Plain text mismatch",
          storedPreview: storedHash.substring(0, 20),
        });
      }
    }

    // Summary
    console.log("\n" + "=".repeat(70));
    console.log("\n📊 Summary:\n");
    console.log(`   ✅ Working: ${working}/${users.length}`);
    console.log(`   ❌ Failing: ${failing}/${users.length}`);

    if (failing > 0) {
      console.log("\n⚠️  Users that will fail login:\n");
      failures.forEach((failure, index) => {
        console.log(
          `${index + 1}. ${failure.email} (${failure.role || "N/A"})`
        );
        console.log(`   Reason: ${failure.reason}`);
        console.log(
          `   Fix: node src/scripts/fix-user-password.js "${failure.email}" "${testPassword}"\n`
        );
      });

      console.log("\n💡 To fix all failing users, run:");
      console.log(`   node src/scripts/fix-all-passwords.js "${testPassword}"`);
    } else {
      console.log("\n✅ All users can login with password: " + testPassword);
    }

    console.log("\n");
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

testAllLogins();
