import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Setup Test Users for Phase 2 Testing
 *
 * This script helps you set up test users with team assignments.
 * Run this after you've created users in your system.
 */

async function setupTestUsers() {
  console.log("=".repeat(60));
  console.log("🔧 SETUP: Test Users for Phase 2");
  console.log("=".repeat(60));
  console.log();

  try {
    // Get all users
    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("user_id, email, full_name, team_id, is_team_head, is_available")
      .order("email");

    if (usersError) {
      console.error("❌ Error fetching users:", usersError);
      return;
    }

    if (!users || users.length === 0) {
      console.log("⚠️  No users found in database");
      console.log("   Please create users first");
      return;
    }

    console.log(`📋 Found ${users.length} users:`);
    console.log();
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email}`);
      console.log(`   Name: ${user.full_name || "N/A"}`);
      console.log(`   Team ID: ${user.team_id || "Not set"}`);
      console.log(`   Team Head: ${user.is_team_head ? "Yes" : "No"}`);
      console.log(`   Available: ${user.is_available ? "Yes" : "No"}`);
      console.log();
    });

    console.log("=".repeat(60));
    console.log("📝 MANUAL SETUP REQUIRED");
    console.log("=".repeat(60));
    console.log();
    console.log(
      "To set up team assignments, run these SQL commands in Supabase:"
    );
    console.log();
    console.log("-- Example: Assign users to Software Team (team_id = 2)");
    console.log("UPDATE users");
    console.log("SET team_id = 2, is_available = true");
    console.log("WHERE email IN ('user1@company.com', 'user2@company.com');");
    console.log();
    console.log("-- Example: Set team head");
    console.log("UPDATE users");
    console.log("SET team_id = 2, is_team_head = true, is_available = true");
    console.log("WHERE email = 'teamhead@company.com';");
    console.log();
    console.log("Team IDs:");
    console.log("  1 = Network Team");
    console.log("  2 = Software Team");
    console.log("  3 = Hardware Team");
    console.log();
    console.log("After updating, run the test script again:");
    console.log("  node src/scripts/test-phase2-assignment.js");
    console.log();
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

setupTestUsers()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });

