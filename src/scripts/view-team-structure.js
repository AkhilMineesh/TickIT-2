import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * View Team Structure
 * Shows all teams, their members, and team heads
 */

async function viewTeamStructure() {
  console.log("=".repeat(70));
  console.log("👥 TEAM STRUCTURE OVERVIEW");
  console.log("=".repeat(70));
  console.log();

  try {
    // Get all users with team assignments
    const { data: allUsers, error: usersError } = await supabase
      .from("users")
      .select(
        "user_id, email, full_name, role, team_id, is_team_head, is_available, glpi_id"
      )
      .order("team_id")
      .order("is_team_head", { ascending: false })
      .order("full_name");

    if (usersError) {
      console.error("❌ Error fetching users:", usersError);
      return;
    }

    if (!allUsers || allUsers.length === 0) {
      console.log("⚠️  No users found in database");
      return;
    }

    // Group users by team
    const teams = {
      1: { name: "Network Team", members: [], head: null },
      2: { name: "Software Team", members: [], head: null },
      3: { name: "Hardware Team", members: [], head: null },
    };

    const noTeam = [];

    allUsers.forEach((user) => {
      if (user.team_id) {
        if (teams[user.team_id]) {
          if (user.is_team_head) {
            teams[user.team_id].head = user;
          } else {
            teams[user.team_id].members.push(user);
          }
        }
      } else {
        noTeam.push(user);
      }
    });

    // Display team structure
    console.log("📊 TEAM STRUCTURE");
    console.log("=".repeat(70));
    console.log();

    [1, 2, 3].forEach((teamId) => {
      const team = teams[teamId];
      const totalMembers = team.head
        ? team.members.length + 1
        : team.members.length;
      const availableMembers = [
        ...(team.head && team.head.is_available ? [team.head] : []),
        ...team.members.filter((m) => m.is_available),
      ].length;

      console.log(`\n${"─".repeat(70)}`);
      console.log(`🏢 ${team.name} (Team ID: ${teamId})`);
      console.log(`   Total Members: ${totalMembers}`);
      console.log(`   Available: ${availableMembers}`);
      console.log(`   Unavailable: ${totalMembers - availableMembers}`);
      console.log();

      // Team Head
      if (team.head) {
        console.log(`   👑 Team Head:`);
        console.log(`      • ${team.head.full_name || team.head.email}`);
        console.log(`        User ID: ${team.head.user_id}`);
        console.log(`        Email: ${team.head.email}`);
        console.log(`        Role: ${team.head.role}`);
        console.log(
          `        Available: ${team.head.is_available ? "✅ Yes" : "❌ No"}`
        );
        console.log(`        GLPI ID: ${team.head.glpi_id || "N/A"}`);
        console.log();
      } else {
        console.log(`   ⚠️  No team head assigned`);
        console.log();
      }

      // Team Members
      if (team.members.length > 0) {
        console.log(`   👥 Team Members (${team.members.length}):`);
        team.members.forEach((member, index) => {
          console.log(
            `      ${index + 1}. ${member.full_name || member.email}`
          );
          console.log(`         User ID: ${member.user_id}`);
          console.log(`         Email: ${member.email}`);
          console.log(`         Role: ${member.role}`);
          console.log(
            `         Available: ${member.is_available ? "✅ Yes" : "❌ No"}`
          );
          console.log(`         GLPI ID: ${member.glpi_id || "N/A"}`);
          console.log();
        });
      } else {
        console.log(`   ℹ️  No team members (only team head)`);
        console.log();
      }
    });

    // Users without team
    if (noTeam.length > 0) {
      console.log(`\n${"─".repeat(70)}`);
      console.log(`❓ Users Without Team Assignment (${noTeam.length}):`);
      noTeam.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.full_name || user.email}`);
        console.log(`      User ID: ${user.user_id}`);
        console.log(`      Role: ${user.role}`);
        console.log();
      });
    }

    // Summary
    console.log(`\n${"─".repeat(70)}`);
    console.log("📈 SUMMARY");
    console.log("─".repeat(70));
    console.log();
    console.log(`Total Users: ${allUsers.length}`);
    console.log(
      `Users with Teams: ${allUsers.filter((u) => u.team_id).length}`
    );
    console.log(`Users without Teams: ${noTeam.length}`);
    console.log();
    console.log("Team Distribution:");
    [1, 2, 3].forEach((teamId) => {
      const team = teams[teamId];
      const total = team.head ? team.members.length + 1 : team.members.length;
      console.log(`   ${team.name}: ${total} member(s)`);
    });
    console.log();

    // Quick SQL to check a specific user
    console.log("💡 TIP: To check which team a user belongs to:");
    console.log("   SELECT user_id, email, full_name, team_id, is_team_head");
    console.log("   FROM users");
    console.log("   WHERE email = 'user@company.com';");
    console.log();
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

viewTeamStructure()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });

