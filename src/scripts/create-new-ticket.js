// Create a new ticket for SLA testing
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function createNewTicket() {
  console.log("🎫 Creating new test ticket for SLA verification...\n");

  try {
    // Get max ID to find next available
    const { data: maxTicket } = await supabase
      .from("ticket_details")
      .select("id")
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextId = maxTicket ? maxTicket.id + 1 : 1;
    console.log(`Using ticket ID: ${nextId}`);

    // Get a valid user
    const { data: users } = await supabase
      .from("users")
      .select("user_id, glpi_id, full_name, email")
      .limit(1);

    let requesterId = 1;
    let requesterLabel = "Test User";
    if (users && users.length > 0) {
      if (users[0].glpi_id && typeof users[0].glpi_id === "number") {
        requesterId = users[0].glpi_id;
      } else if (users[0].user_id && typeof users[0].user_id === "number") {
        requesterId = users[0].user_id;
      }
      requesterLabel = users[0].full_name || users[0].email || "Test User";
    }

    // Create test ticket with explicit ID
    const testTicket = {
      id: nextId,
      name: `SLA Test Ticket - ${new Date().toLocaleString()}`,
      content:
        "This is a test ticket to verify SLA tracking with updated 2/4 minute response/resolution times.",
      status_id: 1, // New
      status_label: "New",
      priority_id: 3, // Medium (Standard SLA: 2min response, 4min resolution)
      priority_label: "Medium",
      urgency_id: 3,
      urgency_label: "Medium",
      impact_id: 3,
      impact_label: "Medium",
      itilcategory_id: 12, // General IT
      itilcategory_label: "General IT",
      type_id: 1, // Incident
      type_label: "Incident",
      requesttypes_id: 7, // Chat
      requesttypes_label: "Chat",
      _users_requester_id: requesterId,
      _users_requester_label: requesterLabel,
      _groups_assign_id: 1,
      _groups_assign_label: "Network Team",
    };

    console.log("Creating ticket...");
    const { data: ticket, error: ticketError } = await supabase
      .from("ticket_details")
      .insert(testTicket)
      .select()
      .single();

    if (ticketError) {
      console.error("❌ Error creating ticket:", ticketError.message);
      console.error("   Details:", ticketError);
      return;
    }

    console.log(`✅ Ticket created successfully!`);
    console.log(`   Ticket ID: ${ticket.id}`);
    console.log(`   Name: ${ticket.name}`);
    console.log(`   Created at: ${ticket.created_at}\n`);

    // Initialize SLA tracking via API
    console.log("🎯 Initializing SLA tracking...");
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const apiResponse = await fetch(`${baseUrl}/api/sla/process`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket_id: ticket.id }),
    }).catch(() => null);

    if (apiResponse && apiResponse.ok) {
      const apiData = await apiResponse.json();
      if (apiData.success) {
        console.log("✅ SLA tracking initialized!");

        // Wait a moment for processing
        await new Promise((resolve) => setTimeout(resolve, 500));

        // Get SLA status
        const statusResponse = await fetch(
          `${baseUrl}/api/sla/process?ticket_id=${ticket.id}`
        );
        if (statusResponse && statusResponse.ok) {
          const statusData = await statusResponse.json();
          if (statusData.success && statusData.status) {
            const sla = statusData.status;
            const def = sla.sla_definitions || {};

            console.log("\n📊 SLA Status:");
            console.log(`   SLA Definition: ${def.name || "N/A"}`);
            console.log(
              `   Response Time: ${def.response_time || "N/A"} minutes`
            );
            console.log(
              `   Resolution Time: ${def.resolution_time || "N/A"} minutes`
            );
            console.log(
              `   Response Deadline: ${
                sla.response_deadline
                  ? new Date(sla.response_deadline).toLocaleString()
                  : "N/A"
              }`
            );
            console.log(
              `   Resolution Deadline: ${
                sla.resolution_deadline
                  ? new Date(sla.resolution_deadline).toLocaleString()
                  : "N/A"
              }`
            );
            console.log(
              `   Response Remaining: ${
                sla.time_remaining_response || 0
              } minutes`
            );
            console.log(
              `   Resolution Remaining: ${
                sla.time_remaining_resolution || 0
              } minutes`
            );

            // Check deadline difference
            if (sla.response_deadline && sla.resolution_deadline) {
              const resp = new Date(sla.response_deadline);
              const res = new Date(sla.resolution_deadline);
              const diff = Math.abs(res - resp) / 60000;
              const expectedDiff =
                (def.resolution_time || 0) - (def.response_time || 0);
              console.log(
                `   Deadline Difference: ${diff.toFixed(
                  1
                )} minutes (expected: ${expectedDiff} minutes)`
              );

              if (Math.abs(diff - expectedDiff) < 0.5) {
                console.log("   ✅ Deadlines are correctly different!");
              } else {
                console.log(
                  "   ⚠️  Deadlines difference doesn't match expected SLA times"
                );
              }
            }
          }
        }
      } else {
        console.log("⚠️  SLA initialization may have failed:", apiData.error);
      }
    } else {
      console.log(
        "⚠️  Could not initialize SLA via API (server may not be running)"
      );
      console.log(
        "   💡 SLA will be initialized when cron job runs or when ticket is viewed"
      );
    }

    console.log(
      `\n💡 View ticket details in the admin dashboard to see SLA tracking`
    );
    console.log(`   Ticket ID: ${ticket.id}`);
  } catch (error) {
    console.error("❌ Error:", error.message);
    console.error(error.stack);
  }
}

createNewTicket()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
