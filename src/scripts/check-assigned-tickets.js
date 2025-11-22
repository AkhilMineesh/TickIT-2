import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Check what tickets are assigned to a user
 */

async function checkAssignedTickets() {
  console.log("=".repeat(60));
  console.log("🔍 Checking Assigned Tickets");
  console.log("=".repeat(60));
  console.log();

  try {
    const userId = "admin_software"; // The user from the test

    // Get all tickets assigned to this user
    const { data: assignedTickets, error } = await supabase
      .from("ticket_details")
      .select("id, name, _users_id_assign, status_id, status_label, created_at")
      .eq("_users_id_assign", userId)
      .in("status_id", [2, 3, 4]); // Processing, Planned, Pending (active tickets)

    if (error) {
      console.error("❌ Error:", error);
      return;
    }

    console.log(`📊 Active tickets assigned to ${userId}:`);
    console.log(`   Count: ${assignedTickets?.length || 0}`);
    console.log();

    if (!assignedTickets || assignedTickets.length === 0) {
      console.log("✅ No active tickets assigned (workload = 0)");
    } else {
      console.log("Tickets:");
      assignedTickets.forEach((ticket, index) => {
        console.log(`   ${index + 1}. Ticket #${ticket.id}: ${ticket.name}`);
        console.log(
          `      Status: ${ticket.status_label} (${ticket.status_id})`
        );
        console.log(
          `      Created: ${new Date(ticket.created_at).toLocaleString()}`
        );
        console.log();
      });
    }

    // Also check ALL tickets assigned (including solved/closed)
    const { data: allAssigned, error: allError } = await supabase
      .from("ticket_details")
      .select("id, name, status_id, status_label")
      .eq("_users_id_assign", userId);

    if (!allError && allAssigned) {
      console.log(
        `📋 Total tickets assigned (all statuses): ${allAssigned.length}`
      );
      if (allAssigned.length > assignedTickets.length) {
        console.log(
          `   (${
            allAssigned.length - assignedTickets.length
          } are solved/closed)`
        );
      }
    }

    // Check if there are any tickets with old INTEGER assignments
    console.log();
    console.log("🔍 Checking for tickets with old INTEGER assignments...");
    const { data: allTickets, error: checkError } = await supabase
      .from("ticket_details")
      .select("id, name, _users_id_assign, status_id")
      .not("_users_id_assign", "is", null);

    if (!checkError && allTickets) {
      const integerAssignments = allTickets.filter(
        (t) => !isNaN(parseInt(t._users_id_assign))
      );
      if (integerAssignments.length > 0) {
        console.log(
          `⚠️  Found ${integerAssignments.length} tickets with INTEGER assignments:`
        );
        integerAssignments.forEach((t) => {
          console.log(
            `   Ticket #${t.id}: _users_id_assign = ${t._users_id_assign} (INTEGER)`
          );
        });
      } else {
        console.log("✅ No tickets with old INTEGER assignments found");
      }
    }
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

checkAssignedTickets()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });

