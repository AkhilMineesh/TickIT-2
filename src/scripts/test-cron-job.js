// Test SLA Cron Job
// This script tests the SLA cron endpoint to ensure it's working
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

// Use native fetch (Node 18+) or fallback
const fetch = globalThis.fetch || require("node-fetch");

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

async function testCronJob() {
  log("\n🧪 Testing SLA Cron Job", "cyan");
  log("=".repeat(60), "cyan");

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const cronSecret = process.env.CRON_SECRET;

  log(`\n📍 Testing endpoint: ${baseUrl}/api/sla/cron`, "blue");

  try {
    const headers = {
      "Content-Type": "application/json",
    };

    // Add auth header if CRON_SECRET is set
    if (cronSecret) {
      headers["Authorization"] = `Bearer ${cronSecret}`;
      log("✅ Using CRON_SECRET for authentication", "green");
    } else {
      log("⚠️  No CRON_SECRET set (endpoint may require auth)", "yellow");
    }

    log("\n⏳ Calling cron endpoint...", "blue");
    const startTime = Date.now();

    const response = await fetch(`${baseUrl}/api/sla/cron`, {
      method: "POST",
      headers,
    });

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    log(`\n⏱️  Response time: ${duration}s`, "blue");

    if (!response.ok) {
      const errorText = await response.text();
      log(`\n❌ Cron job failed!`, "red");
      log(`   Status: ${response.status} ${response.statusText}`, "red");
      log(`   Error: ${errorText}`, "red");
      return false;
    }

    const data = await response.json();
    log(`\n✅ Cron job completed successfully!`, "green");
    log(`   Message: ${data.message || "Success"}`, "blue");
    log(`   Timestamp: ${data.timestamp || "N/A"}`, "blue");

    return true;
  } catch (error) {
    log(`\n❌ Error testing cron job:`, "red");
    log(`   ${error.message}`, "red");

    if (error.code === "ECONNREFUSED") {
      log(`\n💡 Server might not be running. Start it with:`, "yellow");
      log(`   npm run dev`, "blue");
    }

    return false;
  }
}

// Run test
testCronJob()
  .then((success) => {
    if (success) {
      log("\n✅ All tests passed!", "green");
    } else {
      log("\n❌ Tests failed. Check the errors above.", "red");
    }
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    log(`\n💥 Fatal error: ${error.message}`, "red");
    process.exit(1);
  });
