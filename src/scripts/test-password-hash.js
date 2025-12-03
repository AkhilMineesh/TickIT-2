/**
 * Test password hash to verify login will work
 * Usage: node src/scripts/test-password-hash.js <email> <password>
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

const email = process.argv[2] || "thrish@gmail.com";
const testPassword = process.argv[3] || "Test@123";

async function testPasswordHash() {
  try {
    console.log("\n🔐 Testing Password Hash for Login\n");
    console.log("=".repeat(60));
    console.log(`Email: ${email}`);
    console.log(`Test Password: ${testPassword}\n`);

    // Get user from database
    const { data: user, error } = await supabase
      .from("users")
      .select("user_id, email, password_hash")
      .eq("email", email.toLowerCase().trim())
      .maybeSingle();

    if (error) {
      console.error("❌ Error fetching user:", error);
      return;
    }

    if (!user) {
      console.error(`❌ User not found: ${email}`);
      return;
    }

    console.log(`✅ User found: ${user.email}`);
    console.log(`   User ID: ${user.user_id}\n`);

    const storedHash = String(user.password_hash || "").trim();
    console.log(`📊 Stored Hash (from database):`);
    console.log(`   Length: ${storedHash.length}`);
    console.log(`   Full: ${storedHash}`);
    console.log(`   Preview: ${storedHash.substring(0, 40)}...\n`);

    // Hash the test password (same way login form does)
    const encoder = new TextEncoder();
    const data = encoder.encode(testPassword);

    // Use Node.js crypto for server-side hashing (same algorithm as login)
    const hashedPassword = crypto
      .createHash("sha256")
      .update(testPassword)
      .digest("hex");

    console.log(`🔑 Computed Hash (from password "${testPassword}"):`);
    console.log(`   Length: ${hashedPassword.length}`);
    console.log(`   Full: ${hashedPassword}`);
    console.log(`   Preview: ${hashedPassword.substring(0, 40)}...\n`);

    // Compare (case-insensitive, like login does)
    const storedLower = storedHash.toLowerCase();
    const computedLower = hashedPassword.toLowerCase();
    const matches = storedLower === computedLower;

    console.log("=".repeat(60));
    console.log("\n🔍 Comparison:\n");
    console.log(`   Stored (lowercase):   ${storedLower.substring(0, 40)}...`);
    console.log(
      `   Computed (lowercase):  ${computedLower.substring(0, 40)}...`
    );
    console.log(`   Match: ${matches ? "✅ YES" : "❌ NO"}\n`);

    if (matches) {
      console.log("✅ Login should work! Password hash matches.");
    } else {
      console.log("❌ Login will fail! Password hash does NOT match.");
      console.log("\n💡 Possible issues:");
      console.log("   1. Password in database is different from 'Test@123'");
      console.log("   2. Password was hashed differently");
      console.log("   3. There's whitespace or encoding issues");

      // Check if stored hash is actually the hash of something else
      console.log(
        "\n🔍 Checking if stored hash matches any common passwords..."
      );
      const commonPasswords = [
        "Test@123",
        "test@123",
        "Test123",
        "test123",
        "password",
        "Password123",
      ];
      for (const pwd of commonPasswords) {
        const hash = crypto
          .createHash("sha256")
          .update(pwd)
          .digest("hex")
          .toLowerCase();
        if (hash === storedLower) {
          console.log(`   ✅ Found match! Stored password is: "${pwd}"`);
          break;
        }
      }
    }

    console.log("\n");
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

testPasswordHash();
