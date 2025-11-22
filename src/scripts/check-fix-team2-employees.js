/**
 * Check and Fix Team 2 Employees
 * Verifies that employees exist and have correct settings
 */

import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAndFixTeam2Employees() {
  console.log("🔍 Checking Team 2 Employees");
  console.log("=".repeat(70));
  console.log();

  try {
    // Check all users in team 2
    const { data: allTeam2Users, error: allError } = await supabase
      .from("users")
      .select(
        "user_id, full_name, email, role, team_id, is_available, is_team_head"
      )
      .eq("team_id", 2);

    if (allError) {
      console.error("❌ Error fetching team 2 users:", allError);
      return;
    }

    console.log(`📊 All users in Team 2: ${allTeam2Users?.length || 0}`);
    if (allTeam2Users && allTeam2Users.length > 0) {
      allTeam2Users.forEach((user) => {
        console.log(`   - ${user.full_name || user.email}`);
        console.log(`     Role: ${user.role}`);
        console.log(`     Available: ${user.is_available}`);
        console.log(`     Team Head: ${user.is_team_head}`);
        console.log();
      });
    }

    // Check employees specifically (what the query should find)
    const { data: employees, error: empError } = await supabase
      .from("users")
      .select(
        "user_id, full_name, email, role, team_id, is_available, is_team_head"
      )
      .eq("team_id", 2)
      .eq("is_available", true)
      .eq("role", "support employee");

    console.log(`✅ Available employees in Team 2: ${employees?.length || 0}`);
    if (employees && employees.length > 0) {
      employees.forEach((emp) => {
        console.log(`   - ${emp.full_name || emp.email} (${emp.user_id})`);
      });
    } else {
      console.log("   ⚠️  No available employees found!");
      console.log();
      console.log("🔧 Fixing employee records...");

      // Find employees that need fixing
      const { data: employeesToFix } = await supabase
        .from("users")
        .select("user_id, full_name, email, role, team_id, is_available")
        .eq("team_id", 2)
        .in("user_id", ["software_member1", "software_member2"]);

      if (employeesToFix && employeesToFix.length > 0) {
        console.log(`   Found ${employeesToFix.length} members to fix:`);
        employeesToFix.forEach((member) => {
          console.log(
            `   - ${member.user_id}: role=${member.role}, available=${member.is_available}`
          );
        });

        // Fix each member
        for (const member of employeesToFix) {
          const updates = {};
          let needsUpdate = false;

          if (member.role !== "support employee") {
            updates.role = "support employee";
            needsUpdate = true;
            console.log(
              `   → Will set role to "support employee" for ${member.user_id}`
            );
          }

          if (member.is_available !== true) {
            updates.is_available = true;
            needsUpdate = true;
            console.log(
              `   → Will set is_available to true for ${member.user_id}`
            );
          }

          if (needsUpdate) {
            const { error: updateError } = await supabase
              .from("users")
              .update(updates)
              .eq("user_id", member.user_id);

            if (updateError) {
              console.error(
                `   ❌ Error updating ${member.user_id}:`,
                updateError
              );
            } else {
              console.log(`   ✅ Updated ${member.user_id}`);
            }
          } else {
            console.log(`   ✓ ${member.user_id} is already correct`);
          }
        }
      } else {
        console.log(
          "   ⚠️  No members found with user_id 'software_member1' or 'software_member2'"
        );
        console.log("   💡 You may need to create these members first.");
      }
    }

    console.log();
    console.log("=".repeat(70));
    console.log("✅ Check complete!");
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

checkAndFixTeam2Employees()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
