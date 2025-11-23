// List all users in the database to see which emails to update
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "../../.env") });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function listUsers() {
  console.log("📋 Listing all users in the database...\n");

  try {
    const { data: users, error } = await supabase
      .from("users")
      .select("user_id, email, full_name, role, phone_number, team_id")
      .order("email", { ascending: true });

    if (error) {
      console.error("❌ Error fetching users:", error.message);
      process.exit(1);
    }

    if (!users || users.length === 0) {
      console.log("❌ No users found in database");
      process.exit(1);
    }

    console.log(`✅ Found ${users.length} user(s):\n`);

    // Group by role
    const byRole = {
      "Support Employees": [],
      Admins: [],
      Employees: [],
      Others: [],
    };

    users.forEach((user) => {
      const role = (user.role || "").toLowerCase();
      const phoneStatus = user.phone_number
        ? `✅ ${user.phone_number}`
        : "❌ Not set";

      const userInfo = {
        email: user.email,
        name: user.full_name || "N/A",
        role: user.role || "N/A",
        phone: phoneStatus,
        team_id: user.team_id || "N/A",
      };

      if (role.includes("support")) {
        byRole["Support Employees"].push(userInfo);
      } else if (role.includes("admin")) {
        byRole["Admins"].push(userInfo);
      } else if (role.includes("employee")) {
        byRole["Employees"].push(userInfo);
      } else {
        byRole["Others"].push(userInfo);
      }
    });

    // Display by role
    Object.entries(byRole).forEach(([roleName, usersInRole]) => {
      if (usersInRole.length > 0) {
        console.log(`\n📌 ${roleName} (${usersInRole.length}):`);
        console.log("─".repeat(80));
        usersInRole.forEach((user) => {
          console.log(`   Email: ${user.email}`);
          console.log(`   Name: ${user.name}`);
          console.log(`   Role: ${user.role}`);
          console.log(`   Phone: ${user.phone}`);
          console.log(`   Team ID: ${user.team_id}`);
          console.log("");
        });
      }
    });

    // Show SQL update commands
    console.log("\n" + "=".repeat(80));
    console.log("📝 SQL Commands to Update Phone Numbers:\n");

    const supportUsers = byRole["Support Employees"];
    if (supportUsers.length > 0) {
      console.log(
        "-- Support Employees (should have phone numbers for SMS alerts):"
      );
      supportUsers.forEach((user) => {
        if (!user.phone.includes("✅")) {
          console.log(
            `UPDATE users SET phone_number = 'YOUR_PHONE_HERE' WHERE email = '${user.email}';`
          );
        }
      });
      console.log("");
    }

    const adminUsers = byRole["Admins"];
    if (adminUsers.length > 0) {
      console.log("-- Admins (optional, for admin alerts):");
      adminUsers.forEach((user) => {
        if (!user.phone.includes("✅")) {
          console.log(
            `UPDATE users SET phone_number = 'YOUR_PHONE_HERE' WHERE email = '${user.email}';`
          );
        }
      });
      console.log("");
    }

    // Summary
    const usersWithoutPhone = users.filter((u) => !u.phone_number).length;
    const usersWithPhone = users.filter((u) => u.phone_number).length;

    console.log("\n" + "=".repeat(80));
    console.log("📊 Summary:");
    console.log(`   Total Users: ${users.length}`);
    console.log(`   With Phone: ${usersWithPhone}`);
    console.log(`   Without Phone: ${usersWithoutPhone}`);
    console.log("");

    if (usersWithoutPhone > 0) {
      console.log("💡 Tip: Update phone numbers for Support Employees first!");
      console.log(
        "   They receive SMS alerts when tickets are assigned to them.\n"
      );
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

listUsers();
