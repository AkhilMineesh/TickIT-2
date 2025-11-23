// Test SLA SMS alerts end-to-end
// Creates a test ticket with short SLA and monitors for SMS alerts
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { slaEngine } from "../services/sla-engine.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "../../.env") });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testSLASMSAlerts() {
  console.log("🧪 Testing SLA SMS Alerts Integration\n");
  console.log("=".repeat(80));

  try {
    // Step 1: Get a support employee with phone number
    console.log("\n📋 Step 1: Finding support employee with phone number...");
    const { data: supportUsers } = await supabase
      .from("users")
      .select("user_id, email, full_name, phone_number, team_id, glpi_id")
      .eq("role", "support employee")
      .not("phone_number", "is", null)
      .limit(1);

    if (!supportUsers || supportUsers.length === 0) {
      console.log("❌ No support employees with phone numbers found!");
      console.log("\n💡 Please add phone numbers to support employees:");
      console.log("   Run: node src/scripts/list-users.js");
      console.log("   Then update phone numbers in database\n");
      process.exit(1);
    }

    const supportUser = supportUsers[0];
    console.log(`✅ Found: ${supportUser.full_name} (${supportUser.email})`);
    console.log(`   Phone: ${supportUser.phone_number}`);
    console.log(`   Team ID: ${supportUser.team_id}\n`);

    // Step 2: Create test ticket
    console.log(
      "📝 Step 2: Creating test ticket with short SLA (2 min response, 4 min resolution)..."
    );
    // Get a valid requester (any user with numeric ID)
    const { data: requester } = await supabase
      .from("users")
      .select("user_id, glpi_id, email, full_name")
      .or("glpi_id.not.is.null,user_id.not.like.%.%") // Get user with numeric ID
      .limit(1)
      .single();

    const requesterId =
      requester?.glpi_id ||
      (requester?.user_id && !isNaN(parseInt(requester.user_id))
        ? parseInt(requester.user_id)
        : 1);

    const testTicket = {
      name: `SMS Alert Test - ${new Date().toLocaleString()}`,
      content:
        "This is a test ticket to verify SMS alerts for SLA breaches. The ticket has a 2-minute response SLA and 4-minute resolution SLA.",
      status_id: 1, // New
      status_label: "New",
      priority_id: 3, // Medium (will use Standard SLA: 2min response, 4min resolution)
      priority_label: "Medium",
      urgency_id: 3,
      urgency_label: "Medium",
      impact_id: 3,
      impact_label: "Medium",
      itilcategory_id: 12, // General IT
      itilcategory_label: "General IT",
      type_id: 1, // Incident
      type_label: "Incident",
      requesttypes_id: 7, // Chat
      requesttypes_label: "Chat",
      _users_requester_id: requesterId,
      _users_requester_label: requester?.full_name || "Test User",
      _groups_assign_id: supportUser.team_id,
      _groups_assign_label: "Software Team",
      _users_id_assign: supportUser.glpi_id
        ? parseInt(supportUser.glpi_id)
        : supportUser.user_id && !isNaN(parseInt(supportUser.user_id))
        ? parseInt(supportUser.user_id)
        : null, // Assign to support user (so they get SMS)
    };

    const { data: ticket, error: ticketError } = await supabase
      .from("ticket_details")
      .insert(testTicket)
      .select()
      .single();

    if (ticketError) {
      console.error("❌ Error creating ticket:", ticketError.message);
      process.exit(1);
    }

    console.log(`✅ Ticket created: #${ticket.id}`);
    console.log(`   Name: ${ticket.name}\n`);

    // Step 3: Initialize SLA tracking
    console.log("🎯 Step 3: Initializing SLA tracking...");
    const tracking = await slaEngine.processTicketSla(ticket.id);

    if (!tracking) {
      console.error("❌ Failed to initialize SLA tracking");
      process.exit(1);
    }

    console.log("✅ SLA tracking initialized");
    console.log(
      `   Response Deadline: ${new Date(
        tracking.response_deadline
      ).toLocaleString()}`
    );
    console.log(
      `   Resolution Deadline: ${new Date(
        tracking.resolution_deadline
      ).toLocaleString()}`
    );
    console.log(
      `   Response Time: ${
        tracking.sla_definitions?.response_time || "N/A"
      } minutes`
    );
    console.log(
      `   Resolution Time: ${
        tracking.sla_definitions?.resolution_time || "N/A"
      } minutes\n`
    );

    // Calculate time until alerts
    const now = new Date();
    const responseDeadline = new Date(tracking.response_deadline);
    const responseTime = tracking.sla_definitions?.response_time || 2;
    const warningTime = responseTime * 0.2 * 60 * 1000; // 20% in milliseconds
    const criticalTime = responseTime * 0.1 * 60 * 1000; // 10% in milliseconds

    const timeUntilWarning =
      responseDeadline.getTime() -
      now.getTime() -
      (responseTime * 60 * 1000 - warningTime);
    const timeUntilCritical =
      responseDeadline.getTime() -
      now.getTime() -
      (responseTime * 60 * 1000 - criticalTime);
    const timeUntilBreach = responseDeadline.getTime() - now.getTime();

    console.log("⏰ Step 4: Alert Timeline:");
    console.log("─".repeat(80));
    if (timeUntilWarning > 0) {
      console.log(
        `   ⚠️  Warning Alert: ~${Math.round(
          timeUntilWarning / 1000
        )} seconds (20% remaining)`
      );
    }
    if (timeUntilCritical > 0) {
      console.log(
        `   🚨 Critical Alert: ~${Math.round(
          timeUntilCritical / 1000
        )} seconds (10% remaining)`
      );
    }
    console.log(
      `   ❌ Breach Alert: ~${Math.round(
        timeUntilBreach / 1000
      )} seconds (deadline passed)`
    );
    console.log("");

    // Step 5: Monitor for alerts
    console.log("📱 Step 5: Monitoring for SMS alerts...");
    console.log("   SMS will be sent to:", supportUser.phone_number);
    console.log("   Waiting for alerts to trigger...\n");

    let alertsFound = [];
    const maxWaitTime = Math.max(timeUntilBreach + 10000, 150000); // Wait until breach + 10 seconds, or 2.5 minutes max
    const checkInterval = 5000; // Check every 5 seconds
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitTime) {
      // Check for new alerts
      const { data: alerts } = await supabase
        .from("sla_alerts")
        .select("*")
        .eq("ticket_id", ticket.id)
        .order("sent_at", { ascending: false });

      if (alerts && alerts.length > alertsFound.length) {
        const newAlerts = alerts.slice(0, alerts.length - alertsFound.length);
        newAlerts.reverse(); // Show oldest first

        newAlerts.forEach((alert) => {
          console.log(`\n📱 SMS Alert Sent!`);
          console.log(`   Type: ${alert.alert_type.toUpperCase()}`);
          console.log(`   Category: ${alert.alert_category}`);
          console.log(`   Message: ${alert.message}`);
          console.log(
            `   Sent at: ${new Date(alert.sent_at).toLocaleString()}`
          );
          console.log(
            `   Recipient: ${supportUser.full_name} (${supportUser.phone_number})`
          );
        });

        alertsFound = alerts;
      }

      // Check if we've passed the breach time
      if (Date.now() >= responseDeadline.getTime() + 10000) {
        console.log("\n✅ Test complete! All alerts should have been sent.");
        break;
      }

      // Wait before next check
      await new Promise((resolve) => setTimeout(resolve, checkInterval));
      process.stdout.write(".");
    }

    console.log("\n\n" + "=".repeat(80));
    console.log("📊 Test Summary:");
    console.log(`   Ticket ID: #${ticket.id}`);
    console.log(`   Total Alerts: ${alertsFound.length}`);
    console.log(`   SMS Recipient: ${supportUser.phone_number}`);

    if (alertsFound.length > 0) {
      console.log("\n✅ SMS alerts were triggered!");
      console.log("\n💡 Check your phone to verify SMS was received.");
      console.log("   If SMS not received, check:");
      console.log("   - Fast2SMS dashboard for delivery status");
      console.log("   - Phone number is correct");
      console.log("   - Fast2SMS account has balance");
    } else {
      console.log("\n⚠️  No alerts found yet. This might mean:");
      console.log("   - Alerts haven't triggered yet (wait longer)");
      console.log("   - SLA cron job hasn't run");
      console.log("   - Check manually: POST /api/sla/process with ticket_id");
    }

    console.log("\n🔗 View ticket in dashboard:");
    console.log(`   /admin (then search for ticket #${ticket.id})`);
    console.log("");
  } catch (error) {
    console.error("\n❌ Error:", error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testSLASMSAlerts();
