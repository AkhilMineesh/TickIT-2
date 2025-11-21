// Initialize SLA tracking for all existing tickets that don't have it yet
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

async function initializeAllTicketsSla() {
  console.log("\n🎯 Initializing SLA Tracking for All Tickets\n");

  try {
    // Get all tickets
    const { data: allTickets, error: ticketsError } = await supabase
      .from("ticket_details")
      .select(
        "id, name, priority_id, urgency_id, impact_id, status_id, created_at"
      )
      .order("created_at", { ascending: false });

    if (ticketsError) {
      console.log("❌ Error fetching tickets:", ticketsError.message);
      return;
    }

    if (!allTickets || allTickets.length === 0) {
      console.log("⚠️  No tickets found");
      return;
    }

    console.log(`📋 Found ${allTickets.length} total tickets\n`);

    // Get tickets that already have SLA tracking
    const { data: existingSla, error: slaError } = await supabase
      .from("sla_tracking")
      .select("ticket_id");

    if (slaError) {
      console.log(
        "⚠️  Error checking existing SLA tracking:",
        slaError.message
      );
    }

    const ticketsWithSla = new Set((existingSla || []).map((t) => t.ticket_id));
    console.log(`✅ ${ticketsWithSla.size} tickets already have SLA tracking`);

    // Find tickets without SLA tracking
    const ticketsWithoutSla = allTickets.filter(
      (ticket) => !ticketsWithSla.has(ticket.id)
    );

    console.log(
      `📝 ${ticketsWithoutSla.length} tickets need SLA tracking initialized\n`
    );

    if (ticketsWithoutSla.length === 0) {
      console.log("✅ All tickets already have SLA tracking!");
      return;
    }

    // Initialize SLA for each ticket
    let successCount = 0;
    let errorCount = 0;

    console.log("🔄 Initializing SLA tracking...\n");

    for (let i = 0; i < ticketsWithoutSla.length; i++) {
      const ticket = ticketsWithoutSla[i];
      try {
        console.log(
          `[${i + 1}/${ticketsWithoutSla.length}] Processing ticket #${
            ticket.id
          }: ${ticket.name.substring(0, 50)}...`
        );

        // Use API endpoint to process ticket SLA (which will initialize if needed)
        try {
          const response = await fetch(`${baseUrl}/api/sla/process`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ticket_id: ticket.id }),
          });

          if (response && response.ok) {
            const data = await response.json();
            if (data.success) {
              successCount++;
              console.log(`   ✅ SLA tracking initialized`);
            } else {
              errorCount++;
              console.log(`   ⚠️  Failed: ${data.error || "Unknown error"}`);
            }
          } else {
            errorCount++;
            console.log(
              `   ⚠️  API request failed (server may not be running)`
            );
          }
        } catch (fetchError) {
          errorCount++;
          console.log(`   ⚠️  Error: ${fetchError.message}`);
        }

        // Small delay to avoid overwhelming the database
        if (i < ticketsWithoutSla.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      } catch (error) {
        errorCount++;
        console.log(`   ❌ Error: ${error.message}`);
      }
    }

    console.log("\n📊 Summary:");
    console.log(`   ✅ Successfully initialized: ${successCount} tickets`);
    console.log(`   ❌ Failed: ${errorCount} tickets`);
    console.log(`   📋 Total processed: ${ticketsWithoutSla.length} tickets`);

    // Verify the results
    console.log("\n🔍 Verifying results...");
    const { data: finalSla } = await supabase
      .from("sla_tracking")
      .select("ticket_id");

    if (finalSla) {
      console.log(`   ✅ Total tickets with SLA tracking: ${finalSla.length}`);
    }
  } catch (error) {
    console.error("❌ Fatal error:", error.message);
    console.error(error.stack);
  }
}

initializeAllTicketsSla()
  .then(() => {
    console.log("\n💡 Next steps:");
    console.log(
      "   • The cron job will now process all tickets every 5 minutes"
    );
    console.log(
      "   • New tickets will automatically get SLA tracking when created"
    );
    console.log(
      "   • You can manually process a ticket: node src/scripts/reprocess-ticket-sla.js <ticket_id>"
    );
    process.exit(0);
  })
  .catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
