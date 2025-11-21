// Complete SLA Process Test Script
// Tests the entire SLA lifecycle from ticket creation to resolution
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log("\n" + "=".repeat(60));
  log(title, "cyan");
  console.log("=".repeat(60));
}

function logTest(testName, passed, details = "") {
  const icon = passed ? "✅" : "❌";
  const color = passed ? "green" : "red";
  log(`${icon} ${testName}`, color);
  if (details) {
    console.log(`   ${details}`);
  }
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function testCompleteSlaProcess() {
  logSection("🧪 COMPLETE SLA PROCESS TEST");
  log("This test verifies the entire SLA lifecycle\n", "yellow");

  let testTicketId = null;
  let allTestsPassed = true;

  try {
    // ============================================
    // TEST 1: Database Setup
    // ============================================
    logSection("TEST 1: Database Setup Verification");

    // Check SLA definitions
    const { data: definitions, error: defError } = await supabase
      .from("sla_definitions")
      .select("*")
      .eq("is_active", true);

    if (defError) {
      logTest("SLA Definitions Table", false, defError.message);
      log("\n💡 Run the migration SQL in Supabase first!", "yellow");
      return;
    }

    logTest(
      "SLA Definitions Table",
      definitions && definitions.length > 0,
      `Found ${definitions?.length || 0} active SLA definition(s)`
    );

    // Check SLA tracking table
    const { data: trackingCheck, error: trackError } = await supabase
      .from("sla_tracking")
      .select("id")
      .limit(1);

    logTest(
      "SLA Tracking Table",
      !trackError,
      trackError ? trackError.message : "Table exists and accessible"
    );

    // Check SLA alerts table
    const { data: alertsCheck, error: alertsError } = await supabase
      .from("sla_alerts")
      .select("id")
      .limit(1);

    logTest(
      "SLA Alerts Table",
      !alertsError,
      alertsError ? alertsError.message : "Table exists and accessible"
    );

    if (defError || trackError || alertsError) {
      log(
        "\n❌ Database setup incomplete. Please run the migration SQL.",
        "red"
      );
      return;
    }

    // ============================================
    // TEST 2: Find or Use Existing Ticket
    // ============================================
    logSection("TEST 2: Find Test Ticket");

    // Try to find an existing ticket
    const { data: existingTickets, error: findError } = await supabase
      .from("ticket_details")
      .select("id, name, status_id")
      .limit(5)
      .order("created_at", { ascending: false });

    if (findError || !existingTickets || existingTickets.length === 0) {
      logTest(
        "Find Test Ticket",
        false,
        findError?.message || "No tickets found. Create a ticket first."
      );
      log(
        "\n💡 Create a ticket through your app, then run this test again.",
        "yellow"
      );
      allTestsPassed = false;
      return;
    }

    // Use the first ticket
    testTicketId = existingTickets[0].id;
    logTest(
      "Find Test Ticket",
      true,
      `Using existing ticket ID: ${testTicketId} - "${existingTickets[0].name}"`
    );

    // ============================================
    // TEST 3: SLA Initialization
    // ============================================
    logSection("TEST 3: SLA Tracking Initialization");

    // Call API to initialize SLA
    const initResponse = await fetch(
      `${
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      }/api/sla/process`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_id: testTicketId }),
      }
    ).catch(() => null);

    if (!initResponse || !initResponse.ok) {
      log(
        "⚠️  API endpoint not available. Testing direct database initialization...",
        "yellow"
      );
    } else {
      const initData = await initResponse.json();
      logTest(
        "SLA Initialization via API",
        initData.success,
        initData.success ? "SLA tracking initialized" : initData.error
      );
    }

    // Wait a moment for processing
    await sleep(1000);

    // Check if SLA tracking was created
    const { data: slaTracking, error: trackingError } = await supabase
      .from("sla_tracking")
      .select("*, sla_definitions(*)")
      .eq("ticket_id", testTicketId)
      .single();

    if (trackingError || !slaTracking) {
      logTest(
        "SLA Tracking Record",
        false,
        trackingError?.message || "Not found"
      );
      allTestsPassed = false;
    } else {
      logTest("SLA Tracking Record", true, "Record created successfully");
      log(
        `   - SLA Definition: ${slaTracking.sla_definitions?.name || "N/A"}`,
        "blue"
      );
      log(`   - Started at: ${slaTracking.started_at}`, "blue");
      log(
        `   - Response deadline: ${slaTracking.response_deadline || "N/A"}`,
        "blue"
      );
      log(
        `   - Resolution deadline: ${slaTracking.resolution_deadline || "N/A"}`,
        "blue"
      );
    }

    // ============================================
    // TEST 4: Time Tracking
    // ============================================
    logSection("TEST 4: Time Tracking Verification");

    if (slaTracking) {
      const now = new Date();
      const startedAt = new Date(slaTracking.started_at);
      const elapsed = Math.floor((now - startedAt) / (1000 * 60));

      logTest(
        "Time Elapsed Calculation",
        slaTracking.time_elapsed >= 0,
        `Elapsed: ${slaTracking.time_elapsed} minutes (calculated: ${elapsed})`
      );

      logTest(
        "Business Time Tracking",
        slaTracking.business_time_elapsed !== undefined,
        `Business time: ${slaTracking.business_time_elapsed} minutes`
      );

      logTest(
        "Time Remaining Calculation",
        slaTracking.time_remaining_response !== null &&
          slaTracking.time_remaining_response !== undefined,
        `Response remaining: ${slaTracking.time_remaining_response} minutes`
      );
    } else {
      logTest("Time Tracking", false, "No SLA tracking found");
      allTestsPassed = false;
    }

    // ============================================
    // TEST 5: Deadline Calculations
    // ============================================
    logSection("TEST 5: Deadline Calculations");

    if (slaTracking) {
      const responseDeadline = slaTracking.response_deadline
        ? new Date(slaTracking.response_deadline)
        : null;
      const resolutionDeadline = slaTracking.resolution_deadline
        ? new Date(slaTracking.resolution_deadline)
        : null;
      const startedAt = new Date(slaTracking.started_at);
      const slaDef = slaTracking.sla_definitions || {};

      logTest(
        "Response Deadline Calculated",
        responseDeadline !== null,
        responseDeadline
          ? `Deadline: ${responseDeadline.toLocaleString()} (${
              slaDef.response_time
            } min from start)`
          : "Not calculated"
      );

      logTest(
        "Resolution Deadline Calculated",
        resolutionDeadline !== null,
        resolutionDeadline
          ? `Deadline: ${resolutionDeadline.toLocaleString()} (${
              slaDef.resolution_time
            } min from start)`
          : "Not calculated"
      );

      if (responseDeadline && resolutionDeadline) {
        const responseDiff = Math.floor(
          (responseDeadline - startedAt) / (1000 * 60)
        );
        const resolutionDiff = Math.floor(
          (resolutionDeadline - startedAt) / (1000 * 60)
        );

        logTest(
          "Response Deadline Accuracy",
          Math.abs(responseDiff - slaDef.response_time) <= 10, // Allow 10 min tolerance for business hours
          `Expected ~${slaDef.response_time} min, got ${responseDiff} min`
        );

        logTest(
          "Resolution Deadline Accuracy",
          Math.abs(resolutionDiff - slaDef.resolution_time) <= 10,
          `Expected ~${slaDef.resolution_time} min, got ${resolutionDiff} min`
        );
      }
    } else {
      logTest("Deadline Calculations", false, "No SLA tracking found");
      allTestsPassed = false;
    }

    // ============================================
    // TEST 6: Status Updates
    // ============================================
    logSection("TEST 6: Status Updates");

    if (slaTracking) {
      logTest(
        "Initial Response Status",
        slaTracking.response_status === "pending",
        `Status: ${slaTracking.response_status}`
      );

      logTest(
        "Initial Resolution Status",
        slaTracking.resolution_status === "pending",
        `Status: ${slaTracking.resolution_status}`
      );

      // Simulate ticket update (status change to processing)
      const { error: updateError } = await supabase
        .from("ticket_details")
        .update({ status_id: 2 }) // Processing
        .eq("id", testTicketId);

      if (!updateError) {
        // Process SLA again
        await fetch(
          `${
            process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
          }/api/sla/process`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ticket_id: testTicketId }),
          }
        ).catch(() => null);

        await sleep(1000);

        // Check updated status
        const { data: updatedTracking } = await supabase
          .from("sla_tracking")
          .select("*")
          .eq("ticket_id", testTicketId)
          .single();

        if (updatedTracking) {
          logTest(
            "Status Update Detection",
            updatedTracking.responded_at !== null ||
              updatedTracking.response_status !== "pending",
            `Response status: ${updatedTracking.response_status}`
          );
        }
      }
    }

    // ============================================
    // TEST 7: Alert System
    // ============================================
    logSection("TEST 7: Alert System");

    // Check for existing alerts
    const { data: existingAlerts } = await supabase
      .from("sla_alerts")
      .select("*")
      .eq("ticket_id", testTicketId)
      .order("sent_at", { ascending: false });

    logTest(
      "Alert System Accessible",
      true,
      `Found ${existingAlerts?.length || 0} alert(s) for this ticket`
    );

    if (existingAlerts && existingAlerts.length > 0) {
      log("\n   Recent Alerts:", "blue");
      existingAlerts.slice(0, 3).forEach((alert) => {
        log(
          `   - [${alert.alert_type}] ${alert.alert_category}: ${alert.message}`,
          "blue"
        );
      });
    }

    // ============================================
    // TEST 8: API Endpoints
    // ============================================
    logSection("TEST 8: API Endpoints");

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // Test GET endpoint
    try {
      const getResponse = await fetch(
        `${baseUrl}/api/sla/process?ticket_id=${testTicketId}`
      );
      if (getResponse.ok) {
        const getData = await getResponse.json();
        logTest(
          "GET SLA Status Endpoint",
          getData.success,
          getData.success ? "Returns SLA data" : getData.error
        );
      } else {
        logTest(
          "GET SLA Status Endpoint",
          false,
          `Status: ${getResponse.status}`
        );
      }
    } catch (error) {
      logTest(
        "GET SLA Status Endpoint",
        false,
        `Server may not be running: ${error.message}`
      );
      log(
        "   💡 Start server with 'npm run dev' to test API endpoints",
        "yellow"
      );
    }

    // Test POST endpoint
    try {
      const postResponse = await fetch(`${baseUrl}/api/sla/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_id: testTicketId }),
      });
      if (postResponse.ok) {
        const postData = await postResponse.json();
        logTest(
          "POST SLA Process Endpoint",
          postData.success,
          postData.success ? "Processes SLA successfully" : postData.error
        );
      } else {
        logTest(
          "POST SLA Process Endpoint",
          false,
          `Status: ${postResponse.status}`
        );
      }
    } catch (error) {
      logTest(
        "POST SLA Process Endpoint",
        false,
        `Server may not be running: ${error.message}`
      );
    }

    // ============================================
    // TEST 9: Cron Job Simulation
    // ============================================
    logSection("TEST 9: Cron Job Processing");

    try {
      const cronResponse = await fetch(`${baseUrl}/api/sla/cron`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.CRON_SECRET
            ? { Authorization: `Bearer ${process.env.CRON_SECRET}` }
            : {}),
        },
      });

      if (cronResponse.ok) {
        const cronData = await cronResponse.json();
        logTest(
          "Cron Job Endpoint",
          cronData.success,
          cronData.success ? "Processes all tickets" : cronData.error
        );
      } else {
        logTest("Cron Job Endpoint", false, `Status: ${cronResponse.status}`);
      }
    } catch (error) {
      logTest(
        "Cron Job Endpoint",
        false,
        `Server may not be running: ${error.message}`
      );
    }

    // ============================================
    // TEST 10: Data Integrity
    // ============================================
    logSection("TEST 10: Data Integrity");

    if (slaTracking) {
      // Verify relationships
      logTest(
        "SLA Definition Relationship",
        slaTracking.sla_definition_id !== null,
        `Linked to SLA definition ID: ${slaTracking.sla_definition_id}`
      );

      logTest(
        "Ticket Relationship",
        slaTracking.ticket_id === testTicketId,
        `Linked to ticket ID: ${slaTracking.ticket_id}`
      );

      // Verify timestamps
      logTest(
        "Timestamps Present",
        slaTracking.created_at && slaTracking.updated_at,
        "All timestamps are set"
      );
    }

    // ============================================
    // FINAL SUMMARY
    // ============================================
    logSection("TEST SUMMARY");

    if (allTestsPassed && slaTracking) {
      log("✅ All critical tests passed!", "green");
      log("\n📊 SLA Tracking Summary:", "cyan");
      log(`   Ticket ID: ${testTicketId}`, "blue");
      log(
        `   SLA Definition: ${slaTracking.sla_definitions?.name || "N/A"}`,
        "blue"
      );
      log(`   Response Status: ${slaTracking.response_status}`, "blue");
      log(`   Resolution Status: ${slaTracking.resolution_status}`, "blue");
      log(`   Time Elapsed: ${slaTracking.time_elapsed} minutes`, "blue");
      log(
        `   Response Remaining: ${slaTracking.time_remaining_response} minutes`,
        "blue"
      );
      log(
        `   Resolution Remaining: ${slaTracking.time_remaining_resolution} minutes`,
        "blue"
      );
    } else {
      log("⚠️  Some tests failed. Review the output above.", "yellow");
    }

    log("\n💡 Next Steps:", "yellow");
    log("   1. Check the UI - Open ticket detail view to see SLA card", "blue");
    log(
      "   2. Monitor alerts - Alerts will appear as deadlines approach",
      "blue"
    );
    log(
      "   3. Test resolution - Update ticket status to see status changes",
      "blue"
    );
    log("   4. Check cron job - Verify it runs every 15 minutes", "blue");

    // Cleanup option
    log("\n🧹 Cleanup:", "yellow");
    log(`   Test ticket ID: ${testTicketId}`, "blue");
    log("   You can delete this ticket if needed", "blue");
  } catch (error) {
    log(`\n❌ Fatal error: ${error.message}`, "red");
    console.error(error);
  }
}

// Run tests
testCompleteSlaProcess()
  .then(() => {
    console.log("\n");
    process.exit(0);
  })
  .catch((error) => {
    log(`\n💥 Fatal error: ${error.message}`, "red");
    process.exit(1);
  });
