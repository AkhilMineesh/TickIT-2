import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Add a test user for Phase 2 testing
 *
 * Usage:
 * node src/scripts/add-test-user.js
 */

async function addTestUser() {
  console.log("=".repeat(60));
  console.log("👤 ADD TEST USER");
  console.log("=".repeat(60));
  console.log();

  // Test user details - modify as needed
  const testUser = {
    user_id: "test_member_1", // Unique user ID
    username: "testmember", // Username (required field)
    email: "test.member@company.com",
    full_name: "Test Member",
    password_hash: "test123", // Simple password for testing
    role: "employee", // or "admin" if you want team head
    team_id: 2, // 1=Network, 2=Software, 3=Hardware
    is_team_head: false, // Set to true for team head
    is_available: true,
    glpi_id: null, // Will be set if you have GLPI integration
  };

  try {
    console.log("Adding user:", testUser.email);
    console.log();

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabase
      .from("users")
      .select("user_id, email")
      .eq("email", testUser.email)
      .maybeSingle();

    if (existingUser) {
      console.log("⚠️  User already exists!");
      console.log(`   Email: ${existingUser.email}`);
      console.log(`   User ID: ${existingUser.user_id}`);
      console.log();
      console.log("To update this user, run this SQL:");
      console.log();
      console.log(`UPDATE users`);
      console.log(`SET team_id = ${testUser.team_id},`);
      console.log(`    is_available = ${testUser.is_available},`);
      console.log(`    is_team_head = ${testUser.is_team_head}`);
      console.log(`WHERE email = '${testUser.email}';`);
      return;
    }

    // Insert new user
    const { data: newUser, error: insertError } = await supabase
      .from("users")
      .insert(testUser)
      .select()
      .single();

    if (insertError) {
      console.error("❌ Error adding user:", insertError);
      return;
    }

    console.log("✅ User added successfully!");
    console.log();
    console.log("User Details:");
    console.log(`   User ID: ${newUser.user_id}`);
    console.log(`   Email: ${newUser.email}`);
    console.log(`   Name: ${newUser.full_name}`);
    console.log(`   Role: ${newUser.role}`);
    console.log(
      `   Team ID: ${newUser.team_id} (${getTeamName(newUser.team_id)})`
    );
    console.log(`   Team Head: ${newUser.is_team_head ? "Yes" : "No"}`);
    console.log(`   Available: ${newUser.is_available ? "Yes" : "No"}`);
    console.log();
    console.log("Login Credentials:");
    console.log(`   Email: ${testUser.email}`);
    console.log(`   Password: ${testUser.password_hash}`);
    console.log();
    console.log("Next Steps:");
    console.log("1. Log in with the credentials above");
    console.log("2. Go to /support to see the Support Dashboard");
    console.log(
      "3. Create a ticket via chatbot - it should auto-assign to this user"
    );
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

function getTeamName(teamId) {
  const teams = {
    1: "Network Team",
    2: "Software Team",
    3: "Hardware Team",
  };
  return teams[teamId] || "Unknown";
}

addTestUser()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
