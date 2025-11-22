/**
 * Test script to verify SLA breach alerts for team members
 * 
 * This script:
 * 1. Checks if the migration has been run (assigned_user_id column exists)
 * 2. Finds or creates a ticket assigned to a team member
 * 3. Manually triggers a breach or waits for one
 * 4. Verifies that alerts were created for the assigned team member
 * 5. Verifies that alerts were also created for admins
 */

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { existsSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Try multiple possible paths for .env files
const possibleEnvPaths = [
  join(__dirname, "../../.env.local"),
  join(__dirname, "../../.env"),
  "C:/HackOps/TickIT/.env.local",
  "C:/HackOps/TickIT/.env",
];

let envLoaded = false;
for (const envPath of possibleEnvPaths) {
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath });
    envLoaded = true;
    console.log(`📁 Loaded environment from: ${envPath}`);
    break;
  }
}

if (!envLoaded) {
  console.warn("⚠️  No .env file found, trying default locations...");
  dotenv.config(); // Try default .env in current directory
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Missing Supabase credentials");
  console.error("   Required: NEXT_PUBLIC_SUPABASE_URL");
  console.error(
    "   Required: NEXT_PUBLIC_SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testTeamMemberAlerts() {
  console.log("🧪 Testing Team Member SLA Breach Alerts\n");

  try {
    // Step 1: Check if migration has been run
    console.log("Step 1: Checking if migration has been run...");
    const { data: columnCheck, error: columnError } = await supabase.rpc(
      "check_column_exists",
      {
        table_name: "sla_alerts",
        column_name: "assigned_user_id",
      }
    ).catch(async () => {
      // RPC might not exist, try direct query
      const { data, error } = await supabase
        .from("sla_alerts")
        .select("assigned_user_id")
        .limit(1);
      
      if (error && error.code === "42703") {
        // Column doesn't exist
        return { data: null, error: { message: "Column does not exist" } };
      }
      return { data, error: null };
    });

    if (columnError || (columnError && columnError.message?.includes("does not exist"))) {
      console.error("❌ Migration not run! The 'assigned_user_id' column doesn't exist.");
      console.error("   Please run the migration: supabase-migrations/011_add_assigned_user_to_alerts.sql");
      console.error("   Run this SQL in your Supabase SQL Editor!");
      return;
    }

    console.log("✅ Migration has been run (assigned_user_id column exists)\n");

    // Step 2: Find a team member
    console.log("Step 2: Finding a team member for testing...");
    const { data: teamMembers, error: membersError } = await supabase
      .from("users")
      .select("user_id, full_name, email, team_id")
      .eq("role", "support employee")
      .eq("is_available", true)
      .limit(1);

    if (membersError) {
      console.error("❌ Error fetching team members:", membersError);
      return;
    }

    if (!teamMembers || teamMembers.length === 0) {
      console.error("❌ No team members found. Please add a support employee first.");
      return;
    }

    const teamMember = teamMembers[0];
    console.log(`✅ Found team member: ${teamMember.full_name} (${teamMember.email})`);
    console.log(`   User ID: ${teamMember.user_id}`);
    console.log(`   Team ID: ${teamMember.team_id}\n`);

    // Step 3: Find or create a ticket assigned to this team member
    console.log("Step 3: Finding a ticket assigned to this team member...");
    const { data: assignedTickets, error: ticketsError } = await supabase
      .from("ticket_details")
      .select("id, name, status_id, _users_id_assign, created_at")
      .eq("_users_id_assign", teamMember.user_id)
      .not("status_id", "in", "(5,6)") // Not Solved or Closed
      .limit(1);

    if (ticketsError) {
      console.error("❌ Error fetching tickets:", ticketsError);
      return;
    }

    let testTicket;
    if (assignedTickets && assignedTickets.length > 0) {
      testTicket = assignedTickets[0];
      console.log(`✅ Found assigned ticket #${testTicket.id}: ${testTicket.name}\n`);
    } else {
      console.log("⚠️  No assigned tickets found. Creating a test ticket...");
      
      // Create a test ticket
      const { data: newTicket, error: createError } = await supabase
        .from("ticket_details")
        .insert({
          name: "Test Ticket for SLA Alert",
          content: "This is a test ticket to verify SLA breach alerts for team members",
          status_id: 1, // New
          priority_id: 3,
          urgency_id: 3,
          impact_id: 3,
          requesttypes_id: 7, // Chat
          _users_id_assign: teamMember.user_id,
        })
        .select()
        .single();

      if (createError) {
        console.error("❌ Error creating test ticket:", createError);
        return;
      }

      testTicket = newTicket;
      console.log(`✅ Created test ticket #${testTicket.id}\n`);

      // Initialize SLA tracking
      console.log("   Initializing SLA tracking...");
      try {
        const response = await fetch(
          `http://localhost:3000/api/sla/process?ticket_id=${testTicket.id}`,
          {
            method: "GET",
          }
        );
        if (response.ok) {
          console.log("   ✅ SLA tracking initialized\n");
        } else {
          console.warn("   ⚠️  Could not initialize SLA tracking via API");
        }
      } catch (err) {
        console.warn("   ⚠️  Could not initialize SLA tracking (API might not be running)");
      }
    }

    // Step 4: Check current SLA status
    console.log("Step 4: Checking current SLA status...");
    const { data: tracking, error: trackingError } = await supabase
      .from("sla_tracking")
      .select("*")
      .eq("ticket_id", testTicket.id)
      .single();

    if (trackingError || !tracking) {
      console.error("❌ No SLA tracking found for ticket. Please initialize SLA tracking first.");
      return;
    }

    console.log(`   Response Status: ${tracking.response_status}`);
    console.log(`   Response Deadline: ${tracking.response_deadline || "N/A"}`);
    console.log(`   Resolution Deadline: ${tracking.resolution_deadline || "N/A"}\n`);

    // Step 5: Check existing alerts for this ticket
    console.log("Step 5: Checking existing alerts...");
    const { data: existingAlerts, error: alertsError } = await supabase
      .from("sla_alerts")
      .select("*")
      .eq("ticket_id", testTicket.id)
      .order("sent_at", { ascending: false });

    if (alertsError) {
      console.error("❌ Error fetching alerts:", alertsError);
      return;
    }

    console.log(`   Found ${existingAlerts?.length || 0} existing alerts for this ticket`);
    if (existingAlerts && existingAlerts.length > 0) {
      existingAlerts.forEach((alert) => {
        console.log(
          `   - ${alert.alert_type} ${alert.alert_category} alert (assigned_user_id: ${alert.assigned_user_id || "NULL (admin)"})`
        );
      });
    }
    console.log();

    // Step 6: Manually trigger a breach by updating the deadline to the past
    console.log("Step 6: Manually triggering a breach...");
    const pastDeadline = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago

    const { error: updateError } = await supabase
      .from("sla_tracking")
      .update({
        response_deadline: pastDeadline.toISOString(),
        response_status: "pending", // Ensure it's pending so breach can be detected
        responded_at: null, // Clear responded_at to ensure breach is detected
      })
      .eq("ticket_id", testTicket.id);

    if (updateError) {
      console.error("❌ Error updating SLA tracking:", updateError);
      return;
    }

    console.log(`✅ Updated response deadline to ${pastDeadline.toISOString()} (5 minutes ago)\n`);

    // Step 7: Trigger SLA processing to detect breach and send alerts
    console.log("Step 7: Triggering SLA processing to detect breach...");
    try {
      const response = await fetch(
        `http://localhost:3000/api/sla/process?ticket_id=${testTicket.id}`,
        {
          method: "GET",
        }
      );

      if (!response.ok) {
        console.warn("⚠️  Could not trigger SLA processing via API");
        console.warn("   Make sure your Next.js dev server is running (npm run dev)");
        console.warn("   Or wait for the cron job to run (every 5 minutes)\n");
      } else {
        console.log("✅ SLA processing triggered\n");
        // Wait a moment for processing
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    } catch (err) {
      console.warn("⚠️  Could not trigger SLA processing (API might not be running)");
      console.warn("   The cron job will process this automatically (every 5 minutes)\n");
    }

    // Step 8: Check for new alerts
    console.log("Step 8: Checking for new alerts...");
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait a bit more

    const { data: newAlerts, error: newAlertsError } = await supabase
      .from("sla_alerts")
      .select("*")
      .eq("ticket_id", testTicket.id)
      .order("sent_at", { ascending: false })
      .limit(10);

    if (newAlertsError) {
      console.error("❌ Error fetching new alerts:", newAlertsError);
      return;
    }

    console.log(`   Found ${newAlerts?.length || 0} total alerts for this ticket\n`);

    // Step 9: Verify alerts
    console.log("Step 9: Verifying alerts...\n");

    const teamMemberAlerts = newAlerts?.filter(
      (a) => a.assigned_user_id === teamMember.user_id
    ) || [];
    const adminAlerts = newAlerts?.filter(
      (a) => a.assigned_user_id === null
    ) || [];
    const breachAlerts = newAlerts?.filter(
      (a) => a.alert_type === "breached" && a.alert_category === "response"
    ) || [];

    console.log("📊 Alert Summary:");
    console.log(`   Total alerts: ${newAlerts?.length || 0}`);
    console.log(`   Team member alerts (assigned_user_id = ${teamMember.user_id}): ${teamMemberAlerts.length}`);
    console.log(`   Admin alerts (assigned_user_id = NULL): ${adminAlerts.length}`);
    console.log(`   Response breach alerts: ${breachAlerts.length}\n`);

    // Verification results
    console.log("🔍 Verification Results:\n");

    if (breachAlerts.length > 0) {
      console.log("✅ Breach alerts were created");
      
      if (teamMemberAlerts.length > 0) {
        console.log("✅ Team member alert was created");
        const latestTeamAlert = teamMemberAlerts[0];
        console.log(`   - Alert ID: ${latestTeamAlert.id}`);
        console.log(`   - Type: ${latestTeamAlert.alert_type}`);
        console.log(`   - Category: ${latestTeamAlert.alert_category}`);
        console.log(`   - Message: ${latestTeamAlert.message}`);
        console.log(`   - Assigned User ID: ${latestTeamAlert.assigned_user_id}`);
        console.log(`   - Sent at: ${latestTeamAlert.sent_at}\n`);
      } else {
        console.log("❌ Team member alert was NOT created");
        console.log("   Expected an alert with assigned_user_id = " + teamMember.user_id + "\n");
      }

      if (adminAlerts.length > 0) {
        console.log("✅ Admin alert was created");
        const latestAdminAlert = adminAlerts[0];
        console.log(`   - Alert ID: ${latestAdminAlert.id}`);
        console.log(`   - Assigned User ID: ${latestAdminAlert.assigned_user_id} (NULL = admin)\n`);
      } else {
        console.log("⚠️  Admin alert was NOT created (may be expected if duplicate prevention worked)\n");
      }
    } else {
      console.log("⚠️  No breach alerts found yet");
      console.log("   This could mean:");
      console.log("   1. The SLA processing hasn't run yet (wait for cron job or trigger manually)");
      console.log("   2. The ticket was already responded to");
      console.log("   3. There's an issue with the alert creation logic\n");
    }

    // Step 10: Test NotificationBell query
    console.log("Step 10: Testing NotificationBell query for team member...");
    const { data: bellAlerts, error: bellError } = await supabase
      .from("sla_alerts")
      .select("*")
      .eq("alert_type", "breached")
      .eq("is_read", false)
      .eq("assigned_user_id", teamMember.user_id)
      .order("sent_at", { ascending: false })
      .limit(50);

    if (bellError) {
      console.error("❌ Error testing NotificationBell query:", bellError);
    } else {
      console.log(`✅ NotificationBell would show ${bellAlerts?.length || 0} unread breach alerts for this team member\n`);
    }

    console.log("🎉 Test completed!\n");
    console.log("Summary:");
    console.log(`- Ticket #${testTicket.id} is assigned to ${teamMember.full_name}`);
    console.log(`- Response deadline was set to 5 minutes ago to trigger breach`);
    console.log(`- Team member alerts: ${teamMemberAlerts.length > 0 ? "✅ Created" : "❌ Not created"}`);
    console.log(`- Admin alerts: ${adminAlerts.length > 0 ? "✅ Created" : "⚠️  Not created"}`);
    console.log(`\n💡 Next steps:`);
    console.log(`   1. Log in as ${teamMember.email} (or user_id: ${teamMember.user_id})`);
    console.log(`   2. Go to the Support Dashboard`);
    console.log(`   3. Check the notification bell icon in the header`);
    console.log(`   4. You should see ${bellAlerts?.length || 0} unread breach alert(s)`);

  } catch (error) {
    console.error("❌ Test failed:", error);
  }
}

// Run the test
testTeamMemberAlerts()
  .then(() => {
    console.log("\n✅ Test script finished");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Test script error:", error);
    process.exit(1);
  });

