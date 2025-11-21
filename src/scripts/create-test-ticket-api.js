// Create a test ticket via API for SLA testing
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

async function createTestTicketViaAPI() {
  console.log("🎫 Creating test ticket via API for SLA testing...\n");

  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // Create ticket via chat endpoint (which will create a ticket and initialize SLA)
    const ticketData = {
      message:
        "This is a test ticket to verify SLA tracking with 5-minute response time. Please monitor the SLA status.",
      email: "test@example.com",
      source: "chat",
    };

    console.log("Creating ticket via API...");
    const createResponse = await fetch(`${baseUrl}/api/chatreq`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ticketData),
    }).catch((err) => {
      console.error("API call failed:", err.message);
      return null;
    });

    if (!createResponse || !createResponse.ok) {
      console.log(
        "⚠️  Could not create via API. Trying direct database insert..."
      );
      // Fallback to direct insert
      const { createClient } = require("@supabase/supabase-js");
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      );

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

      // Get max ID to avoid conflicts
      const { data: maxTicket } = await supabase
        .from("ticket_details")
        .select("id")
        .order("id", { ascending: false })
        .limit(1)
        .single();

      const nextId = maxTicket ? maxTicket.id + 1 : 1;

      const testTicket = {
        id: nextId,
        name: `SLA Test Ticket - ${new Date().toLocaleString()}`,
        content:
          "This is a test ticket to verify SLA tracking with 5-minute response time. Please monitor the SLA status.",
        status_id: 1,
        status_label: "New",
        priority_id: 3,
        priority_label: "Medium",
        urgency_id: 3,
        urgency_label: "Medium",
        impact_id: 3,
        impact_label: "Medium",
        itilcategory_id: 12,
        itilcategory_label: "General IT",
        type_id: 1,
        type_label: "Incident",
        requesttypes_id: 7,
        requesttypes_label: "Chat",
        _users_requester_id: requesterId,
        _users_requester_label: requesterLabel,
        _groups_assign_id: 1,
        _groups_assign_label: "Network Team",
      };

      const { data: ticket, error: ticketError } = await supabase
        .from("ticket_details")
        .insert(testTicket)
        .select()
        .single();

      if (ticketError) {
        console.error("❌ Error creating ticket:", ticketError.message);
        return null;
      }

      console.log(`✅ Ticket created successfully!`);
      console.log(`   Ticket ID: ${ticket.id}`);
      console.log(`   Name: ${ticket.name}`);
      console.log(`   Created at: ${ticket.created_at}\n`);

      // Initialize SLA
      console.log("🎯 Initializing SLA tracking...");
      const slaResponse = await fetch(`${baseUrl}/api/sla/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_id: ticket.id }),
      }).catch(() => null);

      if (slaResponse && slaResponse.ok) {
        console.log("✅ SLA tracking initialized");
      }

      return ticket.id;
    }

    const result = await createResponse.json();
    console.log("✅ Ticket created via API!");
    console.log("   Response:", JSON.stringify(result, null, 2));

    // Extract ticket ID from response
    const ticketId = result.ticket?.id || result.id || result.data?.id;

    if (ticketId) {
      console.log(`\n✅ Test ticket #${ticketId} created successfully!`);
      console.log(`\n🎯 Next Steps:`);
      console.log(
        `   1. View ticket in admin dashboard: Ticket ID #${ticketId}`
      );
      console.log(`   2. Click on the ticket to see SLA details`);
      console.log(
        `   3. Wait ~1 minute to see warning alert (20% of 5 min = 1 min remaining)`
      );
      console.log(
        `   4. Wait ~30 seconds more to see critical alert (10% of 5 min = 30 sec remaining)`
      );
      console.log(`   5. After 5 minutes, response SLA will breach`);
    }

    return ticketId;
  } catch (error) {
    console.error("\n❌ Error:", error.message);
    console.error(error.stack);
    return null;
  }
}

createTestTicketViaAPI()
  .then((ticketId) => {
    if (ticketId) {
      console.log(`\n✅ Test ticket #${ticketId} ready for SLA testing!`);
    } else {
      console.log(
        `\n⚠️  Could not create test ticket. Please check the errors above.`
      );
    }
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Fatal error:", error);
    process.exit(1);
  });


