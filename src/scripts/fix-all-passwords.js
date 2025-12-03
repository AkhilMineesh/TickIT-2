/**
 * Script to fix all plain text passwords to SHA-256 hash format
 * Usage: node src/scripts/fix-all-passwords.js [password]
 *
 * If password is provided, sets all users to that password (as hash)
 * If not provided, keeps existing passwords but converts to hash format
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

const newPassword = process.argv[2]; // Optional: new password for all users

async function fixAllPasswords() {
  try {
    console.log("\n🔧 Fixing All Passwords to SHA-256 Format\n");
    console.log("=".repeat(60));

    // Get all users
    const { data: users, error } = await supabase
      .from("users")
      .select("user_id, email, username, password_hash")
      .order("email");

    if (error) {
      console.error("❌ Error fetching users:", error);
      return;
    }

    if (!users || users.length === 0) {
      console.log("⚠️  No users found");
      return;
    }

    console.log(`📋 Found ${users.length} user(s)\n`);

    let fixed = 0;
    let skipped = 0;
    let errors = 0;

    for (const user of users) {
      const passwordHash = user.password_hash;

      if (!passwordHash || passwordHash.trim() === "") {
        console.log(
          `⚠️  ${user.email || user.username}: No password set - SKIPPED`
        );
        skipped++;
        continue;
      }

      const trimmedHash = String(passwordHash).trim();
      const isSHA256Hash =
        trimmedHash.length === 64 && /^[a-fA-F0-9]+$/.test(trimmedHash);

      if (isSHA256Hash) {
        console.log(
          `✅ ${user.email || user.username}: Already SHA-256 hash - SKIPPED`
        );
        skipped++;
        continue;
      }

      // Plain text password - convert to hash
      let passwordToHash;
      if (newPassword) {
        // Use provided new password
        passwordToHash = newPassword;
        console.log(
          `🔄 ${user.email || user.username}: Setting new password...`
        );
      } else {
        // Keep existing plain text password, just hash it
        passwordToHash = trimmedHash;
        console.log(
          `🔄 ${user.email || user.username}: Converting plain text to hash...`
        );
      }

      // Hash the password
      const hashedPassword = crypto
        .createHash("sha256")
        .update(passwordToHash)
        .digest("hex");

      // Update in database
      const { error: updateError } = await supabase
        .from("users")
        .update({
          password_hash: hashedPassword,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.user_id);

      if (updateError) {
        console.error(
          `❌ ${user.email || user.username}: Error - ${updateError.message}`
        );
        errors++;
      } else {
        console.log(`   ✅ Fixed! Password is now SHA-256 hash`);
        fixed++;
      }
    }

    // Summary
    console.log("\n" + "=".repeat(60));
    console.log("\n📊 Summary:\n");
    console.log(`   ✅ Fixed: ${fixed}`);
    console.log(`   ⏭️  Skipped: ${skipped}`);
    console.log(`   ❌ Errors: ${errors}`);

    if (fixed > 0) {
      console.log("\n✅ All passwords are now in SHA-256 hash format!");
      if (newPassword) {
        console.log(`\n💡 All users now have password: ${newPassword}`);
      } else {
        console.log(`\n💡 Existing passwords were converted to hash format`);
        console.log(`   Users can still login with their original passwords`);
      }
    }

    console.log("\n");
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

fixAllPasswords();
