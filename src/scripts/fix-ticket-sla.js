// Quick script to reprocess a ticket's SLA via API
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const ticketId = process.argv[2] || 41; // Default to ticket 41
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

console.log(`\n🔄 Reprocessing SLA for ticket ${ticketId}...\n`);

fetch(`${baseUrl}/api/sla/process`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ticket_id: parseInt(ticketId) }),
})
  .then((res) => res.json())
  .then((data) => {
    if (data.success) {
      console.log("✅ SLA reprocessed successfully!");
      console.log("\n📊 Updated SLA Data:");
      if (data.result) {
        const sla = data.result;
        console.log(
          `   Response Remaining: ${sla.time_remaining_response || 0} minutes`
        );
        console.log(
          `   Resolution Remaining: ${
            sla.time_remaining_resolution || 0
          } minutes`
        );
        console.log(
          `   Business Time Elapsed: ${sla.business_time_elapsed || 0} minutes`
        );
        console.log(`   Response Status: ${sla.response_status}`);
        console.log(`   Resolution Status: ${sla.resolution_status}`);
      }
    } else {
      console.log("❌ Error:", data.error);
    }
  })
  .catch((err) => {
    console.log("❌ Failed:", err.message);
    console.log("\n💡 Make sure your dev server is running: npm run dev");
  });
