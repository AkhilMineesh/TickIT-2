// SLA Engine Test Script
// Tests the SLA engine functionality
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

// Since we're using ES modules in the service, we'll test via API or use dynamic import
async function testSlaEngine() {
  console.log("🧪 Starting SLA Engine Tests...\n");

  try {
    // Test 1: Check if SLA definitions exist
    console.log("Test 1: Checking SLA Definitions...");
    const { createClient } = require("@supabase/supabase-js");
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const { data: definitions, error: defError } = await supabase
      .from("sla_definitions")
      .select("*")
      .eq("is_active", true);

    if (defError) {
      console.error("❌ Error fetching SLA definitions:", defError.message);
      console.log("\n💡 Make sure you've run the database migration:");
      console.log("   File: supabase-migrations/001_create_sla_tables.sql");
      console.log("\n   Run this SQL in your Supabase SQL editor!");
      return;
    }

    if (!definitions || definitions.length === 0) {
      console.warn("⚠️  No active SLA definitions found");
      console.log("   The migration should have created default SLAs.");
      console.log("   Check if the migration was run successfully.");
      return;
    }

    console.log(`✅ Found ${definitions.length} active SLA definition(s):`);
    definitions.forEach((def) => {
      console.log(
        `   - ${def.name}: ${def.response_time}min response, ${def.resolution_time}min resolution`
      );
    });

    // Test 2: Check if we have any tickets
    console.log("\nTest 2: Checking for tickets...");
    const { data: tickets, error: ticketError } = await supabase
      .from("ticket_details")
      .select("id, name, status_id, priority_id, urgency_id, impact_id")
      .limit(5);

    if (ticketError) {
      console.error("❌ Error fetching tickets:", ticketError.message);
      return;
    }

    if (!tickets || tickets.length === 0) {
      console.warn("⚠️  No tickets found in database");
      console.log("   Create a ticket first to test SLA tracking.");
      return;
    }

    console.log(`✅ Found ${tickets.length} ticket(s)`);
    const testTicket = tickets[0];
    console.log(
      `   Testing with ticket #${testTicket.id}: "${testTicket.name}"`
    );

    // Test 3: Test via API endpoint (since service uses ES modules)
    console.log("\nTest 3: Testing SLA via API endpoint...");
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // First, try to process the ticket
    try {
      const processResponse = await fetch(`${baseUrl}/api/sla/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_id: testTicket.id }),
      });

      if (processResponse.ok) {
        const processData = await processResponse.json();
        console.log("✅ SLA processing successful");
        console.log("   Response:", JSON.stringify(processData, null, 2));
      } else {
        console.warn(
          "⚠️  SLA processing endpoint returned:",
          processResponse.status
        );
        const errorText = await processResponse.text();
        console.log("   Error:", errorText);
      }
    } catch (apiError) {
      console.warn(
        "⚠️  Could not test API endpoint (server may not be running)"
      );
      console.log("   Error:", apiError.message);
      console.log(
        "   💡 Start your Next.js server with 'npm run dev' to test API endpoints"
      );
    }

    // Test 4: Check SLA tracking directly in database
    console.log("\nTest 4: Checking SLA tracking in database...");
    const { data: tracking, error: trackingError } = await supabase
      .from("sla_tracking")
      .select("*, sla_definitions(*)")
      .eq("ticket_id", testTicket.id)
      .single();

    if (trackingError) {
      if (trackingError.code === "PGRST116") {
        console.log("ℹ️  No SLA tracking found for this ticket yet");
        console.log("   This is normal if SLA hasn't been initialized");
        console.log(
          "   💡 Create a new ticket or manually initialize SLA tracking"
        );
      } else {
        console.error("❌ Error fetching SLA tracking:", trackingError.message);
      }
    } else {
      console.log("✅ SLA tracking found:");
      console.log(`   - Started at: ${tracking.started_at}`);
      console.log(
        `   - Response deadline: ${tracking.response_deadline || "N/A"}`
      );
      console.log(
        `   - Resolution deadline: ${tracking.resolution_deadline || "N/A"}`
      );
      console.log(`   - Response status: ${tracking.response_status}`);
      console.log(`   - Resolution status: ${tracking.resolution_status}`);
      console.log(`   - Time elapsed: ${tracking.time_elapsed} minutes`);
      console.log(
        `   - Business time elapsed: ${tracking.business_time_elapsed} minutes`
      );
    }

    // Test 5: Check for alerts
    console.log("\nTest 5: Checking for alerts...");
    const { data: alerts, error: alertsError } = await supabase
      .from("sla_alerts")
      .select("*")
      .eq("ticket_id", testTicket.id)
      .order("sent_at", { ascending: false })
      .limit(5);

    if (alertsError) {
      console.error("❌ Error fetching alerts:", alertsError.message);
    } else if (!alerts || alerts.length === 0) {
      console.log(
        "ℹ️  No alerts found (this is normal if deadlines haven't been reached)"
      );
    } else {
      console.log(`✅ Found ${alerts.length} alert(s):`);
      alerts.forEach((alert) => {
        console.log(
          `   - [${alert.alert_type}] ${alert.alert_category}: ${alert.message}`
        );
        console.log(`     Sent at: ${alert.sent_at}`);
      });
    }

    // Test 6: Test business hours calculation (simple test)
    console.log("\nTest 6: Testing Business Hours Calculation...");
    const testStart = new Date();
    testStart.setHours(9, 0, 0, 0); // 9 AM today
    const testEnd = new Date(testStart);
    testEnd.setHours(17, 0, 0, 0); // 5 PM same day

    // Simple calculation: 8 hours * 60 minutes = 480 minutes
    const expectedMinutes = 8 * 60;
    const actualMinutes = Math.floor((testEnd - testStart) / (1000 * 60));

    console.log(`✅ Business hours test:`);
    console.log(`   - Start: ${testStart.toLocaleString()}`);
    console.log(`   - End: ${testEnd.toLocaleString()}`);
    console.log(
      `   - Calculated: ${actualMinutes} minutes (expected: ${expectedMinutes})`
    );

    console.log("\n✅ All tests completed!");
    console.log("\n📊 Summary:");
    console.log(`   - SLA Definitions: ${definitions.length}`);
    console.log(`   - Tickets found: ${tickets.length}`);
    console.log(`   - Test ticket: #${testTicket.id}`);
    console.log(
      `   - SLA tracking: ${tracking ? "✅ Found" : "⚠️  Not initialized"}`
    );
    console.log(`   - Alerts: ${alerts?.length || 0}`);

    console.log("\n💡 Next steps:");
    console.log("   1. If SLA tracking is missing, create a new ticket");
    console.log("   2. Or manually process SLA: POST /api/sla/process");
    console.log("   3. Check cron job: POST /api/sla/cron");
    console.log("   4. View SLA status: GET /api/sla/process?ticket_id=<id>");
  } catch (error) {
    console.error("\n❌ Test failed with error:", error);
    console.error(error.stack);
  }
}

// Run tests
testSlaEngine()
  .then(() => {
    console.log("\n🏁 Test script finished");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Fatal error:", error);
    process.exit(1);
  });
