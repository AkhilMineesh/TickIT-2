// Check SLA data directly from database
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const ticketId = process.argv[2];

async function checkSlaData() {
  if (!ticketId) {
    // List all tickets with SLA tracking
    console.log("\n📊 Listing all tickets with SLA tracking\n");
    const { data: allTracking, error: listError } = await supabase
      .from("sla_tracking")
      .select("ticket_id, started_at, response_status, resolution_status")
      .order("started_at", { ascending: false })
      .limit(10);

    if (listError) {
      console.log("❌ Error:", listError.message);
      return;
    }

    if (!allTracking || allTracking.length === 0) {
      console.log("❌ No SLA tracking records found");
      return;
    }

    console.log("Tickets with SLA tracking:");
    allTracking.forEach((t) => {
      console.log(
        `  Ticket ${t.ticket_id}: ${t.response_status}/${t.resolution_status} (started: ${t.started_at})`
      );
    });
    console.log(
      "\n💡 Run with ticket ID: node src/scripts/check-sla-db.js <ticket_id>"
    );
    return;
  }

  console.log(`\n📊 Checking SLA Data for Ticket ${ticketId}\n`);

  // Get SLA tracking
  const { data: tracking, error } = await supabase
    .from("sla_tracking")
    .select("*")
    .eq("ticket_id", parseInt(ticketId))
    .maybeSingle();

  // Get SLA definition separately
  let slaDef = null;
  if (tracking && tracking.sla_definition_id) {
    const { data: def } = await supabase
      .from("sla_definitions")
      .select("*")
      .eq("id", tracking.sla_definition_id)
      .single();
    slaDef = def;
  }

  if (error) {
    console.log("❌ Error:", error.message);
    return;
  }

  if (!tracking) {
    console.log("❌ No SLA tracking found for this ticket");
    return;
  }

  console.log("SLA Tracking Data:");
  console.log(`  SLA Definition ID: ${tracking.sla_definition_id}`);
  console.log(`  Started At: ${tracking.started_at}`);
  console.log(`  Response Deadline: ${tracking.response_deadline}`);
  console.log(`  Resolution Deadline: ${tracking.resolution_deadline}`);
  console.log(`  Response Status: ${tracking.response_status}`);
  console.log(`  Resolution Status: ${tracking.resolution_status}`);
  console.log(`  Responded At: ${tracking.responded_at || "Not yet"}`);
  console.log(`  Resolved At: ${tracking.resolved_at || "Not yet"}`);
  console.log(`  Time Remaining Response: ${tracking.time_remaining_response}`);
  console.log(
    `  Time Remaining Resolution: ${tracking.time_remaining_resolution}`
  );
  console.log(`  Business Time Elapsed: ${tracking.business_time_elapsed}`);

  if (slaDef) {
    console.log("\nSLA Definition:");
    console.log(`  Name: ${slaDef.name}`);
    console.log(`  Response Time: ${slaDef.response_time} minutes`);
    console.log(`  Resolution Time: ${slaDef.resolution_time} minutes`);
    console.log(
      `  Business Hours: ${slaDef.business_hours_start || 9}:00 - ${
        slaDef.business_hours_end || 17
      }:00`
    );
  } else {
    console.log(
      "\n⚠️  SLA Definition not found (ID: " + tracking.sla_definition_id + ")"
    );
  }

  // Check if deadlines are the same
  if (tracking.response_deadline && tracking.resolution_deadline) {
    const resp = new Date(tracking.response_deadline);
    const res = new Date(tracking.resolution_deadline);
    const diff = Math.abs(res - resp) / 60000; // minutes

    console.log("\n⚠️  Deadline Analysis:");
    console.log(`  Response Deadline: ${resp.toISOString()}`);
    console.log(`  Resolution Deadline: ${res.toISOString()}`);
    console.log(`  Difference: ${diff} minutes`);

    if (diff < 1) {
      console.log("  ❌ Both deadlines are identical!");
      console.log("  💡 This ticket was likely created with old SLA values");
      console.log("  💡 The recalculation should fix this for new tickets");
    }
  }
}

checkSlaData()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Error:", err);
    process.exit(1);
  });
