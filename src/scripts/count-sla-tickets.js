// Count how many tickets have SLA tracking
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function countSlaTickets() {
  console.log("\n📊 Counting Tickets with SLA Tracking\n");

  try {
    // Get all SLA tracking records
    const { data: slaTracking, error: trackingError } = await supabase
      .from("sla_tracking")
      .select("ticket_id, response_status, resolution_status, started_at")
      .order("started_at", { ascending: false });

    if (trackingError) {
      console.log("❌ Error fetching SLA tracking:", trackingError.message);
      return;
    }

    if (!slaTracking || slaTracking.length === 0) {
      console.log("⚠️  No tickets have SLA tracking yet");
      return;
    }

    console.log(`✅ Total tickets with SLA tracking: ${slaTracking.length}\n`);

    // Count by status
    const responseStatuses = {};
    const resolutionStatuses = {};
    const now = new Date();

    slaTracking.forEach((tracking) => {
      // Count response statuses
      const respStatus = tracking.response_status || "unknown";
      responseStatuses[respStatus] = (responseStatuses[respStatus] || 0) + 1;

      // Count resolution statuses
      const resStatus = tracking.resolution_status || "unknown";
      resolutionStatuses[resStatus] = (resolutionStatuses[resStatus] || 0) + 1;
    });

    console.log("📈 Response Status Breakdown:");
    Object.entries(responseStatuses).forEach(([status, count]) => {
      console.log(`   ${status}: ${count} ticket(s)`);
    });

    console.log("\n📈 Resolution Status Breakdown:");
    Object.entries(resolutionStatuses).forEach(([status, count]) => {
      console.log(`   ${status}: ${count} ticket(s)`);
    });

    // Get ticket details for these tickets
    const ticketIds = slaTracking.map((t) => t.ticket_id);
    const { data: tickets, error: ticketsError } = await supabase
      .from("ticket_details")
      .select("id, name, status_label, priority_label, created_at")
      .in("id", ticketIds)
      .order("created_at", { ascending: false });

    if (!ticketsError && tickets) {
      console.log("\n📋 Recent Tickets with SLA (last 10):");
      tickets.slice(0, 10).forEach((ticket) => {
        const tracking = slaTracking.find((st) => st.ticket_id === ticket.id);
        console.log(`   Ticket #${ticket.id}: ${ticket.name.substring(0, 50)}`);
        console.log(
          `     Status: ${ticket.status_label}, Priority: ${ticket.priority_label}`
        );
        if (tracking) {
          console.log(
            `     SLA: Response=${tracking.response_status}, Resolution=${tracking.resolution_status}`
          );
        }
        console.log("");
      });

      if (tickets.length > 10) {
        console.log(`   ... and ${tickets.length - 10} more tickets\n`);
      }
    }

    // Count alerts
    const { data: alerts, error: alertsError } = await supabase
      .from("sla_alerts")
      .select("ticket_id, alert_type, is_read")
      .order("sent_at", { ascending: false });

    if (!alertsError && alerts) {
      console.log("\n🚨 SLA Alerts:");
      const unreadAlerts = alerts.filter((a) => !a.is_read).length;
      const breachAlerts = alerts.filter(
        (a) => a.alert_type === "breached"
      ).length;

      console.log(`   Total alerts: ${alerts.length}`);
      console.log(`   Unread alerts: ${unreadAlerts}`);
      console.log(`   Breach alerts: ${breachAlerts}`);

      // Unique tickets with alerts
      const ticketsWithAlerts = new Set(alerts.map((a) => a.ticket_id));
      console.log(`   Tickets with alerts: ${ticketsWithAlerts.size}`);
    }

    console.log("\n💡 Summary:");
    console.log(`   • ${slaTracking.length} tickets have SLA tracking`);
    console.log(
      `   • ${responseStatuses.pending || 0} tickets pending response`
    );
    console.log(
      `   • ${responseStatuses.breached || 0} tickets breached response SLA`
    );
    console.log(
      `   • ${resolutionStatuses.pending || 0} tickets pending resolution`
    );
    console.log(
      `   • ${resolutionStatuses.breached || 0} tickets breached resolution SLA`
    );
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

countSlaTickets()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
