/**
 * Script to fix/reset a user's password
 * Usage: node src/scripts/fix-user-password.js <email> <new-password>
 *
 * This will set the password as a SHA-256 hash (recommended format)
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
  console.error(
    "Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const email = process.argv[2];
const newPassword = process.argv[3];

if (!email || !newPassword) {
  console.error(
    "❌ Usage: node src/scripts/fix-user-password.js <email> <new-password>"
  );
  console.error("\nExample:");
  console.error(
    '  node src/scripts/fix-user-password.js "user@example.com" "MyNewPassword123"'
  );
  process.exit(1);
}

async function fixPassword() {
  try {
    const normalizedEmail = email.trim().toLowerCase();

    console.log(`\n🔧 Fixing password for: ${normalizedEmail}\n`);

    // Check if user exists
    const { data: user, error: fetchError } = await supabase
      .from("users")
      .select("user_id, email, role, password_hash")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (fetchError) {
      console.error("❌ Error fetching user:", fetchError);
      return;
    }

    if (!user) {
      console.error("❌ User not found with email:", normalizedEmail);
      return;
    }

    console.log("✅ User found:");
    console.log(`   User ID: ${user.user_id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Role: ${user.role}`);
    console.log(
      `   Current password_hash: ${user.password_hash ? "Set" : "Not set"}`
    );

    // Hash the new password using SHA-256
    const hashedPassword = crypto
      .createHash("sha256")
      .update(newPassword)
      .digest("hex");

    console.log(`\n📝 Setting new password...`);
    console.log(
      `   New password (hashed): ${hashedPassword.substring(0, 20)}...`
    );

    // Update the password
    const { data: updatedUser, error: updateError } = await supabase
      .from("users")
      .update({
        password_hash: hashedPassword,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.user_id)
      .select("user_id, email")
      .single();

    if (updateError) {
      console.error("❌ Error updating password:", updateError);
      return;
    }

    console.log("\n✅ Password updated successfully!");
    console.log(`   User: ${updatedUser.email}`);
    console.log(`   Password format: SHA-256 hash (64 hex characters)`);
    console.log(`\n💡 You can now login with:`);
    console.log(`   Email: ${normalizedEmail}`);
    console.log(`   Password: ${newPassword}`);
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

fixPassword();
