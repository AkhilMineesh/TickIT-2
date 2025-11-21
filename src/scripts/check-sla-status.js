// Check SLA status for a ticket
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const ticketId = process.argv[2] || 41;
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

console.log(`\n📊 Checking SLA Status for Ticket ${ticketId}\n`);

fetch(`${baseUrl}/api/sla/process?ticket_id=${ticketId}`)
  .then((res) => res.json())
  .then((data) => {
    if (data.success && data.status) {
      const sla = data.status;
      const def = sla.sla_definitions || {};

      console.log("✅ SLA Status Retrieved\n");
      console.log("SLA Definition:");
      console.log(`  Name: ${def.name || "N/A"}`);
      console.log(`  Response Time: ${def.response_time || "N/A"} minutes`);
      console.log(`  Resolution Time: ${def.resolution_time || "N/A"} minutes`);
      console.log("\nTime Tracking:");
      console.log(`  Started: ${sla.started_at}`);
      console.log(`  Elapsed: ${sla.time_elapsed || 0} minutes`);
      console.log(
        `  Business Elapsed: ${sla.business_time_elapsed || 0} minutes`
      );
      console.log("\nDeadlines:");
      console.log(`  Response: ${sla.response_deadline || "N/A"}`);
      console.log(`  Resolution: ${sla.resolution_deadline || "N/A"}`);
      console.log("\nTime Remaining:");
      console.log(`  Response: ${sla.time_remaining_response || 0} minutes`);
      console.log(
        `  Resolution: ${sla.time_remaining_resolution || 0} minutes`
      );
      console.log("\nStatus:");
      console.log(`  Response: ${sla.response_status || "N/A"}`);
      console.log(`  Resolution: ${sla.resolution_status || "N/A"}`);

      // Check if deadlines are the same
      if (sla.response_deadline && sla.resolution_deadline) {
        const resp = new Date(sla.response_deadline);
        const res = new Date(sla.resolution_deadline);
        const diff = Math.abs(res - resp) / 60000; // minutes
        if (diff < 1) {
          console.log("\n⚠️  WARNING: Both deadlines are the same!");
          console.log(
            `   Expected difference: ${
              (def.resolution_time || 0) - (def.response_time || 0)
            } minutes`
          );
        } else {
          console.log(`\n✅ Deadlines are different (${diff} minutes apart)`);
        }
      }
    } else {
      console.log(
        "❌ Failed to get SLA status:",
        data.error || "Unknown error"
      );
    }
  })
  .catch((err) => {
    console.log("❌ Error:", err.message);
    console.log("\n💡 Make sure your dev server is running: npm run dev");
  });
