import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Quick check: Which team does a user belong to?
 *
 * Usage: node src/scripts/check-user-team.js <email>
 * Example: node src/scripts/check-user-team.js test.member@company.com
 */

const email = process.argv[2];

if (!email) {
  console.log("Usage: node src/scripts/check-user-team.js <email>");
  console.log(
    "Example: node src/scripts/check-user-team.js test.member@company.com"
  );
  process.exit(1);
}

async function checkUserTeam() {
  try {
    const { data: user, error } = await supabase
      .from("users")
      .select(
        "user_id, email, full_name, role, team_id, is_team_head, is_available"
      )
      .eq("email", email)
      .maybeSingle();

    if (error) {
      console.error("❌ Error:", error);
      return;
    }

    if (!user) {
      console.log(`❌ User not found: ${email}`);
      return;
    }

    console.log("=".repeat(60));
    console.log("👤 USER TEAM INFORMATION");
    console.log("=".repeat(60));
    console.log();
    console.log(`Email: ${user.email}`);
    console.log(`Name: ${user.full_name || "N/A"}`);
    console.log(`User ID: ${user.user_id}`);
    console.log(`Role: ${user.role}`);
    console.log();

    if (user.team_id) {
      const teamNames = {
        1: "Network Team",
        2: "Software Team",
        3: "Hardware Team",
      };
      console.log(`✅ Team: ${teamNames[user.team_id]} (ID: ${user.team_id})`);
      console.log(`   Team Head: ${user.is_team_head ? "Yes 👑" : "No"}`);
      console.log(`   Available: ${user.is_available ? "Yes ✅" : "No ❌"}`);
    } else {
      console.log(`⚠️  No team assignment`);
      console.log(`   This user is not assigned to any team`);
    }
    console.log();
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

checkUserTeam()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });

