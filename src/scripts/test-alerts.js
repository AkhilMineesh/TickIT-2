// Test SLA alerts creation
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const ticketId = process.argv[2] || 42; // Use ticket 42 (the new one we just created)
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

console.log(`\n🧪 Testing SLA Alerts for Ticket ${ticketId}\n`);

async function testAlerts() {
  // First, check current SLA status
  console.log("1️⃣ Checking current SLA status...");
  const statusResponse = await fetch(
    `${baseUrl}/api/sla/process?ticket_id=${ticketId}`
  ).catch(() => null);

  if (!statusResponse || !statusResponse.ok) {
    console.log("❌ Could not get SLA status (server may not be running)");
    return;
  }

  const statusData = await statusResponse.json();
  if (statusData.success && statusData.status) {
    const sla = statusData.status;
    console.log(`   Response Status: ${sla.response_status}`);
    console.log(`   Resolution Status: ${sla.resolution_status}`);
    console.log(
      `   Response Remaining: ${sla.time_remaining_response || 0} minutes`
    );
    console.log(
      `   Resolution Remaining: ${sla.time_remaining_resolution || 0} minutes`
    );

    if (sla.response_deadline) {
      const deadline = new Date(sla.response_deadline);
      const now = new Date();
      const isBreached = now > deadline;
      console.log(`   Response Deadline: ${deadline.toLocaleString()}`);
      console.log(`   Response Breached: ${isBreached ? "✅ YES" : "❌ NO"}`);
    }

    if (sla.resolution_deadline) {
      const deadline = new Date(sla.resolution_deadline);
      const now = new Date();
      const isBreached = now > deadline;
      console.log(`   Resolution Deadline: ${deadline.toLocaleString()}`);
      console.log(`   Resolution Breached: ${isBreached ? "✅ YES" : "❌ NO"}`);
    }
  }

  // Process the ticket to trigger alert checks
  console.log("\n2️⃣ Processing ticket to check for alerts...");
  const processResponse = await fetch(`${baseUrl}/api/sla/process`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ticket_id: parseInt(ticketId) }),
  }).catch(() => null);

  if (!processResponse || !processResponse.ok) {
    console.log("❌ Could not process ticket (server may not be running)");
    return;
  }

  const processData = await processResponse.json();
  if (processData.success) {
    console.log("✅ Ticket processed");
  }

  // Wait a moment for alerts to be created
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Check for alerts
  console.log("\n3️⃣ Checking for alerts...");
  const { createClient } = require("@supabase/supabase-js");
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const { data: alerts, error: alertsError } = await supabase
    .from("sla_alerts")
    .select("*")
    .eq("ticket_id", parseInt(ticketId))
    .order("sent_at", { ascending: false });

  if (alertsError) {
    console.log("❌ Error fetching alerts:", alertsError.message);
    return;
  }

  if (!alerts || alerts.length === 0) {
    console.log("⚠️  No alerts found in database");
    console.log("   This could mean:");
    console.log("   - Ticket hasn't breached yet");
    console.log("   - Alerts were already sent (check for duplicates)");
    console.log("   - Alert creation failed");
  } else {
    console.log(`✅ Found ${alerts.length} alert(s):\n`);
    alerts.forEach((alert, index) => {
      console.log(`   Alert ${index + 1}:`);
      console.log(`     Type: ${alert.alert_type}`);
      console.log(`     Category: ${alert.alert_category}`);
      console.log(`     Message: ${alert.message}`);
      console.log(`     Sent At: ${new Date(alert.sent_at).toLocaleString()}`);
      console.log(`     Is Read: ${alert.is_read}`);
      console.log("");
    });
  }
}

testAlerts()
  .then(() => {
    console.log("\n💡 If no alerts were found but ticket has breached:");
    console.log("   - Wait for the cron job to run (every 5 minutes)");
    console.log(
      "   - Or manually trigger: node src/scripts/reprocess-ticket-sla.js " +
        ticketId
    );
    process.exit(0);
  })
  .catch((err) => {
    console.error("Error:", err);
    process.exit(1);
  });
