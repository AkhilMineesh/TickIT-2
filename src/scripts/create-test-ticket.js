// Create a test ticket for SLA testing
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "../../.env") });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function createTestTicket() {
  console.log("🎫 Creating test ticket for SLA testing...\n");

  try {
    // Get a valid user ID and name
    const { data: users } = await supabase
      .from("users")
      .select("user_id, glpi_id, full_name, email")
      .limit(1);

    // Try to use glpi_id if available, otherwise user_id, otherwise default to 1
    let requesterId = 1;
    let requesterLabel = "Test User";
    if (users && users.length > 0) {
      // Check if glpi_id exists and is numeric
      if (users[0].glpi_id && typeof users[0].glpi_id === "number") {
        requesterId = users[0].glpi_id;
      } else if (users[0].user_id && typeof users[0].user_id === "number") {
        requesterId = users[0].user_id;
      } else if (
        typeof users[0].user_id === "string" &&
        !isNaN(parseInt(users[0].user_id))
      ) {
        requesterId = parseInt(users[0].user_id);
      }
      requesterLabel = users[0].full_name || users[0].email || "Test User";
    }

    // Create test ticket with all required fields including labels
    const testTicket = {
      name: `SLA Test Ticket - ${new Date().toLocaleString()}`,
      content:
        "This is a test ticket to verify SLA tracking with 5-minute response time. Please monitor the SLA status.",
      status_id: 1, // New
      status_label: "New",
      priority_id: 3, // Medium (will use Standard SLA: 5min response, 10min resolution)
      priority_label: "Medium",
      urgency_id: 3, // Medium
      urgency_label: "Medium",
      impact_id: 3, // Medium
      impact_label: "Medium",
      itilcategory_id: 12, // General IT
      itilcategory_label: "General IT",
      type_id: 1, // Incident
      type_label: "Incident",
      requesttypes_id: 7, // Chat
      requesttypes_label: "Chat",
      _users_requester_id: requesterId,
      _users_requester_label: requesterLabel,
      _groups_assign_id: 1, // Network Team (default)
      _groups_assign_label: "Network Team",
    };

    console.log("Creating ticket with data:", {
      name: testTicket.name,
      priority: testTicket.priority_id,
      urgency: testTicket.urgency_id,
      impact: testTicket.impact_id,
    });

    // Make sure we don't include an ID - let the database auto-generate it
    // Explicitly exclude 'id' field if it exists
    const ticketToInsert = { ...testTicket };
    delete ticketToInsert.id;

    const { data: ticket, error: ticketError } = await supabase
      .from("ticket_details")
      .insert(ticketToInsert)
      .select()
      .single();

    if (ticketError) {
      console.error("❌ Error creating ticket:", ticketError.message);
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
      console.log("✅ SLA tracking initialized via API");
      if (apiData.result) {
        console.log(
          `   Response Deadline: ${apiData.result.response_deadline || "N/A"}`
        );
        console.log(
          `   Resolution Deadline: ${
            apiData.result.resolution_deadline || "N/A"
          }`
        );
        console.log(
          `   Time Remaining (Response): ${
            apiData.result.time_remaining_response || "N/A"
          } minutes`
        );
        console.log(
          `   Time Remaining (Resolution): ${
            apiData.result.time_remaining_resolution || "N/A"
          } minutes`
        );
      }
    } else {
      console.log(
        "⚠️  API not available. SLA will initialize on next cron run or when you:"
      );
      console.log(`   POST /api/sla/process with {"ticket_id": ${ticket.id}}`);
    }

    // Wait a moment and check SLA status
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log("\n📊 Checking SLA Status from Database...");
    const { data: slaStatus } = await supabase
      .from("sla_tracking")
      .select("*, sla_definitions(*)")
      .eq("ticket_id", ticket.id)
      .single();

    if (slaStatus) {
      console.log("✅ SLA Tracking Details:");
      console.log(
        `   SLA Definition: ${slaStatus.sla_definitions?.name || "N/A"}`
      );
      console.log(
        `   Response Time: ${
          slaStatus.sla_definitions?.response_time || "N/A"
        } minutes`
      );
      console.log(
        `   Resolution Time: ${
          slaStatus.sla_definitions?.resolution_time || "N/A"
        } minutes`
      );

      if (slaStatus.response_deadline) {
        const responseDeadline = new Date(slaStatus.response_deadline);
        const now = new Date();
        const minutesUntilDeadline = Math.floor(
          (responseDeadline - now) / (1000 * 60)
        );
        console.log(
          `   Response Deadline: ${responseDeadline.toLocaleString()} (${minutesUntilDeadline} minutes from now)`
        );
      }

      if (slaStatus.resolution_deadline) {
        const resolutionDeadline = new Date(slaStatus.resolution_deadline);
        const now = new Date();
        const minutesUntilDeadline = Math.floor(
          (resolutionDeadline - now) / (1000 * 60)
        );
        console.log(
          `   Resolution Deadline: ${resolutionDeadline.toLocaleString()} (${minutesUntilDeadline} minutes from now)`
        );
      }

      console.log(
        `   Time Remaining (Response): ${
          slaStatus.time_remaining_response || "N/A"
        } minutes`
      );
      console.log(
        `   Time Remaining (Resolution): ${
          slaStatus.time_remaining_resolution || "N/A"
        } minutes`
      );
      console.log(`   Response Status: ${slaStatus.response_status}`);
      console.log(`   Resolution Status: ${slaStatus.resolution_status}`);
    } else {
      console.log("⚠️  SLA tracking not found yet.");
      console.log("   It will be created when:");
      console.log("   - Next cron job runs (every 15 minutes), OR");
      console.log("   - You manually call: POST /api/sla/process");
    }

    console.log("\n🎯 Next Steps:");
    console.log(
      `   1. View ticket in admin dashboard: Ticket ID #${ticket.id}`
    );
    console.log(
      `   2. Click on the ticket to see SLA details in the enhanced view`
    );
    console.log(
      `   3. Wait ~1 minute to see warning alert (20% of 5 min = 1 min remaining)`
    );
    console.log(
      `   4. Wait ~30 seconds more to see critical alert (10% of 5 min = 30 sec remaining)`
    );
    console.log(`   5. After 5 minutes, response SLA will breach`);
    console.log(
      `   6. Update ticket status to "Processing" to see response SLA mark as "met"`
    );
    console.log(
      `   7. Update ticket status to "Solved" to see resolution SLA mark as "met"`
    );

    console.log(`\n🔗 Quick Links:`);
    console.log(`   - Admin Dashboard: /admin (then click Tickets tab)`);
    console.log(
      `   - View SLA Status: GET /api/sla/process?ticket_id=${ticket.id}`
    );
    console.log(
      `   - Process SLA: POST /api/sla/process with {"ticket_id": ${ticket.id}}`
    );

    return ticket.id;
  } catch (error) {
    console.error("\n❌ Error:", error.message);
    console.error(error.stack);
    return null;
  }
}

createTestTicket()
  .then((ticketId) => {
    if (ticketId) {
      console.log(`\n✅ Test ticket #${ticketId} created successfully!`);
    }
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Fatal error:", error);
    process.exit(1);
  });
