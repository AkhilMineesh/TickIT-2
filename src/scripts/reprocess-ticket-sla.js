// Reprocess a ticket's SLA to update with new SLA definitions
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

// Use native fetch (Node 18+) or fallback
const fetch =
  globalThis.fetch ||
  (() => {
    throw new Error(
      "fetch is not available. Please use Node.js 18+ or start the dev server and use the API directly."
    );
  });

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function reprocessTicketSla(ticketId) {
  log("\n🔄 Reprocessing Ticket SLA", "cyan");
  log("=".repeat(60), "cyan");

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (!ticketId) {
    log("\n❌ Please provide a ticket ID", "red");
    log(
      "Usage: node src/scripts/reprocess-ticket-sla.js <ticket_id>",
      "yellow"
    );
    process.exit(1);
  }

  try {
    log(`\n📍 Processing ticket: ${ticketId}`, "blue");
    log(`📍 Endpoint: ${baseUrl}/api/sla/process`, "blue");

    // Process the ticket
    log("\n⏳ Processing SLA...", "blue");
    const response = await fetch(`${baseUrl}/api/sla/process`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket_id: parseInt(ticketId) }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      log(`\n❌ Failed to process ticket!`, "red");
      log(`   Status: ${response.status}`, "red");
      log(`   Error: ${errorText}`, "red");
      return false;
    }

    const data = await response.json();

    if (data.success && data.result) {
      const sla = data.result;
      const slaDef = sla.sla_definitions || {};

      log(`\n✅ Ticket SLA reprocessed successfully!`, "green");
      log(`\n📊 SLA Details:`, "cyan");
      log(`   SLA Definition: ${slaDef.name || "N/A"}`, "blue");
      log(`   Response Time: ${slaDef.response_time || "N/A"} minutes`, "blue");
      log(
        `   Resolution Time: ${slaDef.resolution_time || "N/A"} minutes`,
        "blue"
      );
      log(`\n⏱️  Time Tracking:`, "cyan");
      log(`   Time Elapsed: ${sla.time_elapsed || 0} minutes`, "blue");
      log(
        `   Business Time Elapsed: ${sla.business_time_elapsed || 0} minutes`,
        "blue"
      );
      log(
        `   Response Remaining: ${sla.time_remaining_response || 0} minutes`,
        "blue"
      );
      log(
        `   Resolution Remaining: ${
          sla.time_remaining_resolution || 0
        } minutes`,
        "blue"
      );
      log(`\n📅 Deadlines:`, "cyan");
      log(`   Response Deadline: ${sla.response_deadline || "N/A"}`, "blue");
      log(
        `   Resolution Deadline: ${sla.resolution_deadline || "N/A"}`,
        "blue"
      );
      log(`\n📊 Status:`, "cyan");
      log(`   Response Status: ${sla.response_status || "N/A"}`, "blue");
      log(`   Resolution Status: ${sla.resolution_status || "N/A"}`, "blue");

      return true;
    } else {
      log(`\n⚠️  Response received but no SLA data`, "yellow");
      log(`   Response: ${JSON.stringify(data, null, 2)}`, "blue");
      return false;
    }
  } catch (error) {
    log(`\n❌ Error reprocessing ticket:`, "red");
    log(`   ${error.message}`, "red");

    if (error.code === "ECONNREFUSED") {
      log(`\n💡 Server might not be running. Start it with:`, "yellow");
      log(`   npm run dev`, "blue");
    }

    return false;
  }
}

// Get ticket ID from command line
const ticketId = process.argv[2];

reprocessTicketSla(ticketId)
  .then((success) => {
    if (success) {
      log("\n✅ Reprocessing completed!", "green");
      log(
        "\n💡 Refresh the ticket detail page to see updated SLA status",
        "yellow"
      );
    } else {
      log("\n❌ Reprocessing failed. Check the errors above.", "red");
    }
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    log(`\n💥 Fatal error: ${error.message}`, "red");
    process.exit(1);
  });
