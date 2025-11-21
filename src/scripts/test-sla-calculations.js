// Quick SLA Calculation Test Script
// Tests the fixed calculation logic via API
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const fetch = require("node-fetch");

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

async function testSlaCalculations() {
  logSection("🧪 SLA CALCULATION TESTS");

  // Test 1: Business Hours Calculation
  logSection("TEST 1: Business Hours Calculation");

  const testStart = new Date("2024-01-15T09:00:00"); // Monday 9 AM
  const testEnd = new Date("2024-01-15T17:00:00"); // Monday 5 PM

  const businessHours = slaEngine.calculateBusinessHours(
    testStart,
    testEnd,
    9, // 9 AM
    17, // 5 PM
    [1, 2, 3, 4, 5] // Mon-Fri
  );

  const expectedHours = 8 * 60; // 8 hours = 480 minutes
  logTest(
    "8-hour business day calculation",
    businessHours === expectedHours,
    `Expected: ${expectedHours} minutes, Got: ${businessHours} minutes`
  );

  // Test 2: Partial Day Calculation
  logSection("TEST 2: Partial Day Calculation");

  const partialStart = new Date("2024-01-15T10:30:00"); // Monday 10:30 AM
  const partialEnd = new Date("2024-01-15T14:45:00"); // Monday 2:45 PM

  const partialHours = slaEngine.calculateBusinessHours(
    partialStart,
    partialEnd,
    9,
    17,
    [1, 2, 3, 4, 5]
  );

  const expectedPartial = 4 * 60 + 15; // 4 hours 15 minutes = 255 minutes
  logTest(
    "Partial day calculation (10:30 AM - 2:45 PM)",
    partialHours === expectedPartial,
    `Expected: ${expectedPartial} minutes, Got: ${partialHours} minutes`
  );

  // Test 3: Weekend Skip
  logSection("TEST 3: Weekend Skip");

  const fridayEnd = new Date("2024-01-19T17:00:00"); // Friday 5 PM
  const mondayStart = new Date("2024-01-22T09:00:00"); // Monday 9 AM

  const weekendHours = slaEngine.calculateBusinessHours(
    fridayEnd,
    mondayStart,
    9,
    17,
    [1, 2, 3, 4, 5]
  );

  logTest(
    "Weekend skip (Friday 5 PM to Monday 9 AM)",
    weekendHours === 0,
    `Expected: 0 minutes (weekend), Got: ${weekendHours} minutes`
  );

  // Test 4: Deadline Calculation - Same Day
  logSection("TEST 4: Deadline Calculation - Same Day");

  const sameDayStart = new Date("2024-01-15T10:00:00"); // Monday 10 AM
  const deadline30min = slaEngine.calculateDeadline(
    sameDayStart,
    30, // 30 minutes
    9,
    17,
    [1, 2, 3, 4, 5]
  );

  const expectedDeadline = new Date("2024-01-15T10:30:00");
  const deadlineMatch =
    deadline30min &&
    Math.abs(deadline30min.getTime() - expectedDeadline.getTime()) < 60000; // Within 1 minute

  logTest(
    "30-minute deadline same day",
    deadlineMatch,
    `Expected: ${expectedDeadline.toLocaleString()}, Got: ${deadline30min?.toLocaleString()}`
  );

  // Test 5: Deadline Calculation - Next Day
  logSection("TEST 5: Deadline Calculation - Next Day");

  const lateDayStart = new Date("2024-01-15T16:45:00"); // Monday 4:45 PM
  const deadline30minNext = slaEngine.calculateDeadline(
    lateDayStart,
    30, // 30 minutes (but only 15 min left today)
    9,
    17,
    [1, 2, 3, 4, 5]
  );

  const expectedNextDay = new Date("2024-01-16T09:15:00"); // Tuesday 9:15 AM
  const nextDayMatch =
    deadline30minNext &&
    Math.abs(deadline30minNext.getTime() - expectedNextDay.getTime()) < 60000;

  logTest(
    "30-minute deadline crossing to next day",
    nextDayMatch,
    `Expected: ${expectedNextDay.toLocaleString()}, Got: ${deadline30minNext?.toLocaleString()}`
  );

  // Test 6: Deadline Calculation - Outside Business Hours
  logSection("TEST 6: Deadline Calculation - Outside Business Hours");

  const outsideHoursStart = new Date("2024-01-15T20:00:00"); // Monday 8 PM (outside hours)
  const deadlineOutside = slaEngine.calculateDeadline(
    outsideHoursStart,
    60, // 60 minutes
    9,
    17,
    [1, 2, 3, 4, 5]
  );

  const expectedOutside = new Date("2024-01-16T10:00:00"); // Tuesday 10 AM (next business day + 1 hour)
  const outsideMatch =
    deadlineOutside &&
    Math.abs(deadlineOutside.getTime() - expectedOutside.getTime()) < 60000;

  logTest(
    "Deadline starting outside business hours",
    outsideMatch,
    `Expected: ${expectedOutside.toLocaleString()}, Got: ${deadlineOutside?.toLocaleString()}`
  );

  // Test 7: Weekend Start
  logSection("TEST 7: Weekend Start");

  const weekendStart = new Date("2024-01-20T10:00:00"); // Saturday 10 AM
  const deadlineWeekend = slaEngine.calculateDeadline(
    weekendStart,
    60, // 60 minutes
    9,
    17,
    [1, 2, 3, 4, 5]
  );

  const expectedWeekend = new Date("2024-01-22T10:00:00"); // Monday 10 AM (next business day)
  const weekendMatch =
    deadlineWeekend &&
    Math.abs(deadlineWeekend.getTime() - expectedWeekend.getTime()) < 60000;

  logTest(
    "Deadline starting on weekend",
    weekendMatch,
    `Expected: ${expectedWeekend.toLocaleString()}, Got: ${deadlineWeekend?.toLocaleString()}`
  );

  logSection("TEST SUMMARY");
  log("✅ All calculation tests completed!", "green");
  log("\n💡 Next steps:", "yellow");
  log(
    "   1. Run the complete test: node src/scripts/test-sla-complete.js",
    "blue"
  );
  log("   2. Test with a real ticket via API", "blue");
  log("   3. Check the UI to see SLA calculations", "blue");
}

// Run tests
testSlaCalculations()
  .then(() => {
    console.log("\n");
    process.exit(0);
  })
  .catch((error) => {
    log(`\n💥 Error: ${error.message}`, "red");
    console.error(error);
    process.exit(1);
  });
