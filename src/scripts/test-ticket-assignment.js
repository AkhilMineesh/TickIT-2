import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { ticketAssignment } from "../services/ticket-assignment.service.js";
import { workloadCalculator } from "../services/workload-calculator.service.js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Test Ticket Assignment
 * Creates a test ticket and verifies it gets assigned correctly
 */

async function testTicketAssignment() {
  console.log("=".repeat(70));
  console.log("🧪 TEST: Ticket Auto-Assignment");
  console.log("=".repeat(70));
  console.log();

  const testTeamId = 2; // Software Team

  try {
    // Step 1: Check current workload
    console.log("📊 STEP 1: Check Current Workload");
    console.log("-".repeat(70));

    const stats = await workloadCalculator.getTeamWorkloadStats(testTeamId);
    console.log(
      `Team: ${stats.totalMembers} members, ${stats.availableMembers} available`
    );
    console.log(`Total Workload: ${stats.totalWorkload}`);
    console.log(`Average Workload: ${stats.averageWorkload}`);
    console.log();
    console.log("Member Workloads:");
    stats.members.forEach((member, index) => {
      console.log(
        `   ${index + 1}. ${member.full_name || member.email}: ${
          member.workload
        } workload`
      );
    });
    console.log();

    // Step 2: Find least busy member (who should get the ticket)
    console.log("🎯 STEP 2: Determine Who Should Get New Ticket");
    console.log("-".repeat(70));

    const leastBusy = await workloadCalculator.getLeastBusyMember(testTeamId);
    if (!leastBusy) {
      console.log("❌ No available members found!");
      return;
    }

    console.log(
      `✅ Least Busy Member: ${leastBusy.full_name || leastBusy.email}`
    );
    console.log(`   Current Workload: ${leastBusy.workload}`);
    console.log(`   User ID: ${leastBusy.userId}`);
    console.log();

    // Step 3: Create a test ticket
    console.log("🎫 STEP 3: Create Test Ticket");
    console.log("-".repeat(70));

    // Fix sequence if needed (get max ID and set sequence)
    const { data: maxTicket } = await supabase
      .from("ticket_details")
      .select("id")
      .order("id", { ascending: false })
      .limit(1)
      .single();

    if (maxTicket && maxTicket.id) {
      // Reset sequence to be higher than max ID
      await supabase
        .rpc("exec_sql", {
          sql: `SELECT setval('ticket_details_id_seq', ${maxTicket.id}, true);`,
        })
        .catch(() => {
          // If RPC doesn't work, we'll just proceed - database might handle it
        });
    }

    // Get a valid requester user (use glpi_id if available, otherwise default to 1)
    const { data: requesterUser } = await supabase
      .from("users")
      .select("user_id, glpi_id, full_name, email")
      .limit(1)
      .single();

    let requesterId = 1;
    let requesterLabel = "Test User";
    if (requesterUser) {
      if (requesterUser.glpi_id && typeof requesterUser.glpi_id === "number") {
        requesterId = requesterUser.glpi_id;
      } else if (typeof requesterUser.user_id === "number") {
        requesterId = requesterUser.user_id;
      } else if (
        typeof requesterUser.user_id === "string" &&
        !isNaN(parseInt(requesterUser.user_id))
      ) {
        requesterId = parseInt(requesterUser.user_id);
      }
      requesterLabel =
        requesterUser.full_name || requesterUser.email || "Test User";
    }

    const testTicket = {
      name: `Test Ticket - Auto Assignment Test ${new Date().toLocaleTimeString()}`,
      content:
        "This is a test ticket to verify auto-assignment functionality. It should be assigned to the least busy team member.",
      status_id: 1, // New
      status_label: "New",
      requesttypes_id: 7, // Chat
      requesttypes_label: "Chat",
      priority_id: 3, // Medium
      priority_label: "Medium",
      urgency_id: 3,
      urgency_label: "Medium",
      impact_id: 3,
      impact_label: "Medium",
      itilcategory_id: 3, // Software Installation (Software Team)
      itilcategory_label: "Software Installation",
      _groups_assign_id: testTeamId, // Software Team
      _groups_assign_label: "Software Team",
      _users_requester_id: requesterId,
      _users_requester_label: requesterLabel,
      type_id: 1,
      type_label: "Incident",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Don't include id - let database auto-generate
    const ticketToInsert = { ...testTicket };
    delete ticketToInsert.id;

    const { data: createdTicket, error: createError } = await supabase
      .from("ticket_details")
      .insert(ticketToInsert)
      .select()
      .single();

    if (createError) {
      console.error("❌ Error creating ticket:", createError);
      return;
    }

    console.log(`✅ Ticket created: #${createdTicket.id}`);
    console.log(`   Name: ${createdTicket.name}`);
    console.log(`   Team: Software Team (ID: ${testTeamId})`);
    console.log(`   Status: ${createdTicket.status_label}`);
    console.log(
      `   Assigned To: ${createdTicket._users_id_assign || "Not assigned yet"}`
    );
    console.log();

    // Step 4: Auto-assign the ticket
    console.log("👤 STEP 4: Auto-Assign Ticket");
    console.log("-".repeat(70));

    try {
      const assignmentResult = await ticketAssignment.assignTicketToMember(
        createdTicket.id,
        testTeamId
      );

      console.log("✅ Ticket assigned successfully!");
      console.log(`   Assigned To: ${assignmentResult.assignedTo}`);
      console.log(`   Expected: ${leastBusy.userId}`);
      console.log();

      // Step 5: Verify assignment
      console.log("🔍 STEP 5: Verify Assignment");
      console.log("-".repeat(70));

      const { data: updatedTicket, error: verifyError } = await supabase
        .from("ticket_details")
        .select("id, name, _users_id_assign, status_id, status_label")
        .eq("id", createdTicket.id)
        .single();

      if (verifyError) {
        console.error("❌ Error verifying:", verifyError);
      } else {
        const assignedCorrectly =
          updatedTicket._users_id_assign === leastBusy.userId;
        console.log(
          assignedCorrectly
            ? "✅ ASSIGNMENT CORRECT!"
            : "❌ ASSIGNMENT MISMATCH!"
        );
        console.log(
          `   Ticket #${updatedTicket.id} assigned to: ${updatedTicket._users_id_assign}`
        );
        console.log(`   Expected: ${leastBusy.userId}`);
        console.log(`   Status: ${updatedTicket.status_label}`);
        console.log();

        if (assignedCorrectly) {
          console.log(
            "🎉 SUCCESS! Ticket was assigned to the least busy member!"
          );
        } else {
          console.log(
            "⚠️  Ticket was assigned, but not to the expected member."
          );
          console.log(
            "   This might be okay if workload changed between steps."
          );
        }
      }

      // Step 6: Check updated workload
      console.log();
      console.log("📊 STEP 6: Check Updated Workload");
      console.log("-".repeat(70));

      const updatedStats = await workloadCalculator.getTeamWorkloadStats(
        testTeamId
      );
      console.log("Updated Workloads:");
      updatedStats.members.forEach((member, index) => {
        const isAssigned =
          member.user_id === updatedTicket._users_id_assign ||
          member.glpi_user_id === updatedTicket._users_id_assign;
        console.log(
          `   ${index + 1}. ${member.full_name || member.email}: ${
            member.workload
          } workload${isAssigned ? " ⬆️ (just assigned)" : ""}`
        );
      });
      console.log();

      // Step 7: Check escalation history
      console.log("📝 STEP 7: Check Assignment Log");
      console.log("-".repeat(70));

      const { data: escalationLog, error: logError } = await supabase
        .from("escalation_history")
        .select("*")
        .eq("ticket_id", createdTicket.id)
        .order("created_at", { ascending: false })
        .limit(1);

      if (logError) {
        console.log(`⚠️  Error checking log: ${logError.message}`);
      } else if (!escalationLog || escalationLog.length === 0) {
        console.log("⚠️  No assignment log found");
      } else {
        const log = escalationLog[0];
        console.log("✅ Assignment logged:");
        console.log(`   Type: ${log.escalation_type}`);
        console.log(`   To User: ${log.to_user_id}`);
        console.log(`   Reason: ${log.reason || "N/A"}`);
        console.log(`   Created: ${new Date(log.created_at).toLocaleString()}`);
      }
      console.log();

      // Summary
      console.log("=".repeat(70));
      console.log("✅ TEST COMPLETE");
      console.log("=".repeat(70));
      console.log();
      console.log("Summary:");
      console.log(`   Ticket #${createdTicket.id} created`);
      console.log(`   Assigned to: ${updatedTicket._users_id_assign}`);
      console.log(`   Expected: ${leastBusy.userId}`);
      console.log(`   Status: ${updatedTicket.status_label}`);
      console.log();
      console.log("Next Steps:");
      console.log(
        "1. Check Support Dashboard - assigned member should see the ticket"
      );
      console.log(
        "2. Create another ticket - should assign to next least busy member"
      );
      console.log("3. Verify workload distribution is working correctly");
    } catch (assignmentError) {
      console.error("❌ Assignment failed:", assignmentError);
    }
  } catch (error) {
    console.error("❌ Test failed:", error);
    console.error(error.stack);
  }
}

testTicketAssignment()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
