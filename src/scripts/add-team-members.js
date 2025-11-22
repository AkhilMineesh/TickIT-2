/**
 * Add Team Members to a Team
 *
 * This script adds new team members to a specific team
 *
 * Usage: node src/scripts/add-team-members.js
 */

import { createClient } from "@supabase/supabase-js";
import readline from "readline";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(query) {
  return new Promise((resolve) => rl.question(query, resolve));
}

async function addTeamMembers() {
  console.log("👥 Add Team Members to Team");
  console.log("=".repeat(70));
  console.log();

  try {
    // Get team ID
    const teamIdInput = await question(
      "Enter Team ID (1=Network, 2=Software, 3=Hardware): "
    );
    const teamId = parseInt(teamIdInput);

    if (!teamId || teamId < 1 || teamId > 3) {
      console.error("❌ Invalid team ID. Must be 1, 2, or 3.");
      rl.close();
      return;
    }

    const teamNames = {
      1: "Network Team",
      2: "Software Team",
      3: "Hardware Team",
    };

    console.log(
      `\n✅ Adding members to ${teamNames[teamId]} (Team ID: ${teamId})`
    );
    console.log();

    // Get number of members to add
    const numMembersInput = await question(
      "How many members to add? (default: 2): "
    );
    const numMembers = parseInt(numMembersInput) || 2;

    const members = [];

    for (let i = 1; i <= numMembers; i++) {
      console.log(`\n--- Member ${i} ---`);

      const fullName = await question("Full Name: ");
      const email = await question("Email: ");
      const username =
        (await question("Username (or press Enter to use email): ")) ||
        email.split("@")[0];
      const password =
        (await question("Password (or press Enter for 'password123'): ")) ||
        "password123";
      const isTeamHeadInput = await question(
        "Is Team Head? (y/n, default: n): "
      );
      const isTeamHead = isTeamHeadInput.toLowerCase() === "y";

      // Generate user_id (format: team_name_username)
      const teamPrefix = teamNames[teamId].toLowerCase().replace(" team", "");
      const userId = `${teamPrefix}_${username
        .toLowerCase()
        .replace(/\s+/g, "_")}`;

      members.push({
        user_id: userId,
        username: username,
        full_name: fullName,
        email: email,
        password_hash: password, // Password hash (stored as plain text for now)
        role: "employee", // Team members are employees (unless they're team head, then they can be admin)
        team_id: teamId,
        is_team_head: isTeamHead,
        is_available: true,
        group_id: teamId, // Assuming group_id matches team_id
      });
    }

    console.log("\n📋 Summary:");
    console.log("-".repeat(70));
    members.forEach((m, idx) => {
      console.log(`${idx + 1}. ${m.full_name} (${m.email})`);
      console.log(`   User ID: ${m.user_id}`);
      console.log(`   Team Head: ${m.is_team_head ? "Yes" : "No"}`);
    });
    console.log();

    const confirm = await question("Create these members? (y/n): ");
    if (confirm.toLowerCase() !== "y") {
      console.log("❌ Cancelled.");
      rl.close();
      return;
    }

    // Insert members
    console.log("\n🔄 Creating members...");
    const { data: createdMembers, error } = await supabase
      .from("users")
      .insert(members)
      .select();

    if (error) {
      console.error("❌ Error creating members:", error);
      console.error("   Details:", error.message);
      rl.close();
      return;
    }

    console.log("\n✅ Successfully created members!");
    console.log("-".repeat(70));
    createdMembers.forEach((member, idx) => {
      console.log(`${idx + 1}. ${member.full_name}`);
      console.log(`   User ID: ${member.user_id}`);
      console.log(`   Email: ${member.email}`);
      console.log(`   Team: ${teamNames[teamId]}`);
      console.log(`   Team Head: ${member.is_team_head ? "Yes" : "No"}`);
      console.log();
    });

    console.log("✅ All members added successfully!");
    console.log();
    console.log("Next Steps:");
    console.log("1. These members can now log in with their email");
    console.log("2. They will see tickets in their Support Dashboard");
    console.log("3. You can now reassign tickets to them");
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    rl.close();
  }
}

// Run script
addTeamMembers()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
