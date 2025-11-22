/**
 * Test script to verify that ticket reassignments update the database correctly
 * This helps debug why Employee Dashboard might not be updating
 */

import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testReassignmentUpdate() {
  console.log("🔍 Testing ticket reassignment database updates...\n");

  try {
    // Find a ticket that has a requester (for Employee Dashboard testing)
    const { data: tickets, error: ticketsError } = await supabase
      .from("ticket_details")
      .select(
        "id, name, _users_requester_id, _users_id_assign, status_id, updated_at"
      )
      .not("_users_requester_id", "is", null)
      .limit(5);

    if (ticketsError) {
      console.error("❌ Error fetching tickets:", ticketsError);
      return;
    }

    if (!tickets || tickets.length === 0) {
      console.log("⚠️ No tickets found with requesters");
      return;
    }

    console.log(`📋 Found ${tickets.length} tickets with requesters:\n`);
    tickets.forEach((t) => {
      console.log(`  Ticket #${t.id}: ${t.name}`);
      console.log(`    Requester: ${t._users_requester_id}`);
      console.log(
        `    Current Assignee: ${t._users_id_assign || "Unassigned"}`
      );
      console.log(`    Status: ${t.status_id}`);
      console.log(`    Last Updated: ${t.updated_at}`);
      console.log("");
    });

    // Test: Manually update a ticket's assignee to simulate reassignment
    const testTicket = tickets[0];
    console.log(`\n🧪 Testing reassignment on Ticket #${testTicket.id}...\n`);

    const beforeUpdate = new Date().toISOString();
    console.log(`Before update timestamp: ${beforeUpdate}`);

    // Update the ticket (simulating a reassignment)
    const newAssignee =
      testTicket._users_id_assign === "admin_software"
        ? "software_member1"
        : "admin_software";

    const { data: updatedTicket, error: updateError } = await supabase
      .from("ticket_details")
      .update({
        _users_id_assign: newAssignee,
        updated_at: new Date().toISOString(),
      })
      .eq("id", testTicket.id)
      .select()
      .single();

    if (updateError) {
      console.error("❌ Error updating ticket:", updateError);
      return;
    }

    console.log("✅ Ticket updated successfully!");
    console.log(`   New Assignee: ${updatedTicket._users_id_assign}`);
    console.log(`   New Updated At: ${updatedTicket.updated_at}`);

    // Verify the update
    const { data: verifiedTicket, error: verifyError } = await supabase
      .from("ticket_details")
      .select("id, _users_id_assign, updated_at")
      .eq("id", testTicket.id)
      .single();

    if (verifyError) {
      console.error("❌ Error verifying update:", verifyError);
      return;
    }

    console.log("\n🔍 Verification:");
    console.log(`   Assignee in DB: ${verifiedTicket._users_id_assign}`);
    console.log(`   Updated At in DB: ${verifiedTicket.updated_at}`);

    if (verifiedTicket._users_id_assign === newAssignee) {
      console.log(
        "\n✅ Database update confirmed! The reassignment is working correctly."
      );
      console.log(
        "\n💡 If Employee Dashboard is not updating, the issue is likely:"
      );
      console.log("   1. Real-time subscription not triggering");
      console.log("   2. Filter not matching (check _users_requester_id)");
      console.log("   3. Component not re-rendering after fetch");
    } else {
      console.log("\n❌ Database update failed! Assignee mismatch.");
    }

    // Restore original assignee
    console.log("\n🔄 Restoring original assignee...");
    await supabase
      .from("ticket_details")
      .update({
        _users_id_assign: testTicket._users_id_assign,
        updated_at: testTicket.updated_at,
      })
      .eq("id", testTicket.id);

    console.log("✅ Original state restored.");
  } catch (error) {
    console.error("❌ Unexpected error:", error);
  }
}

// Run the test
testReassignmentUpdate()
  .then(() => {
    console.log("\n✨ Test completed!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Test failed:", error);
    process.exit(1);
  });
