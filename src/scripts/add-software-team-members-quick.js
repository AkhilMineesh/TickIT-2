/**
 * Quick Script: Add 2 Members to Software Team (Team ID: 2)
 *
 * This script quickly adds 2 pre-configured members to the Software Team
 * Modify the member details below as needed
 */

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function addSoftwareTeamMembers() {
  console.log("👥 Adding 2 Members to Software Team");
  console.log("=".repeat(70));
  console.log();

  // Pre-configured members (modify these as needed)
  const members = [
    {
      user_id: "software_member1",
      username: "member1",
      full_name: "Software Member 1",
      email: "software.member1@company.com",
      password_hash: "password123", // Default password - change after first login
      role: "employee", // Team members are employees, not admins
      team_id: 2,
      is_team_head: false,
      is_available: true,
      group_id: 2,
    },
    {
      user_id: "software_member2",
      username: "member2",
      full_name: "Software Member 2",
      email: "software.member2@company.com",
      password_hash: "password123", // Default password - change after first login
      role: "employee", // Team members are employees, not admins
      team_id: 2,
      is_team_head: false,
      is_available: true,
      group_id: 2,
    },
  ];

  console.log("📋 Members to be added:");
  members.forEach((m, idx) => {
    console.log(`${idx + 1}. ${m.full_name} (${m.email})`);
    console.log(`   User ID: ${m.user_id}`);
  });
  console.log();

  try {
    // Check if members already exist
    const existingUserIds = members.map((m) => m.user_id);
    const { data: existing, error: checkError } = await supabase
      .from("users")
      .select("user_id")
      .in("user_id", existingUserIds);

    if (checkError) {
      console.error("❌ Error checking existing members:", checkError);
      return;
    }

    if (existing && existing.length > 0) {
      console.log("⚠️  Some members already exist:");
      existing.forEach((u) => console.log(`   - ${u.user_id}`));
      console.log();
      console.log(
        "💡 To update existing members, modify this script or use SQL directly."
      );
      return;
    }

    // Insert members
    console.log("🔄 Creating members...");
    const { data: createdMembers, error } = await supabase
      .from("users")
      .insert(members)
      .select();

    if (error) {
      console.error("❌ Error creating members:", error);
      console.error("   Details:", error.message);

      // If duplicate key error, provide helpful message
      if (error.code === "23505") {
        console.log();
        console.log(
          "💡 Some members already exist. Check the database or modify user_id values."
        );
      }
      return;
    }

    console.log();
    console.log("✅ Successfully created members!");
    console.log("=".repeat(70));
    createdMembers.forEach((member, idx) => {
      console.log(`${idx + 1}. ${member.full_name}`);
      console.log(`   User ID: ${member.user_id}`);
      console.log(`   Email: ${member.email}`);
      console.log(`   Team: Software Team (ID: 2)`);
      console.log(`   Available: ${member.is_available ? "Yes" : "No"}`);
      console.log();
    });

    console.log("✅ All members added successfully!");
    console.log();
    console.log("Login Credentials:");
    console.log("   Default Password: password123");
    console.log("   (Users should change this after first login)");
    console.log();
    console.log("Next Steps:");
    console.log(
      "1. These members can now log in with their email and password"
    );
    console.log("2. They will see tickets in their Support Dashboard");
    console.log("3. You can now reassign tickets to them");
    console.log();
    console.log("💡 To customize member details, edit this script and change:");
    console.log("   - full_name");
    console.log("   - email");
    console.log("   - user_id");
    console.log("   - username");
    console.log("   - password_hash");
  } catch (error) {
    console.error("❌ Error:", error);
    console.error("   Stack:", error.stack);
  }
}

// Run script
addSoftwareTeamMembers()
  .then(() => {
    console.log("Script completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
