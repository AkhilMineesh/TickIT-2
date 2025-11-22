import "dotenv/config";
import { workloadCalculator } from "../services/workload-calculator.service.js";
import { ticketAssignment } from "../services/ticket-assignment.service.js";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Test Phase 2: Workload Calculator & Ticket Assignment
 *
 * Tests:
 * 1. Get team members
 * 2. Calculate workload for members
 * 3. Find least busy member
 * 4. Test ticket assignment
 * 5. Verify assignment in database
 */

async function testPhase2() {
  console.log("=".repeat(60));
  console.log("🧪 PHASE 2 TEST: Workload Calculator & Ticket Assignment");
  console.log("=".repeat(60));
  console.log();

  try {
    // Test 1: Get Team Members
    console.log("📋 TEST 1: Get Team Members");
    console.log("-".repeat(60));

    const testTeamId = 2; // Software Team (adjust as needed)
    const teamMembers = await workloadCalculator.getTeamMembers(testTeamId);

    if (!teamMembers || teamMembers.length === 0) {
      console.log("⚠️  No team members found for team", testTeamId);
      console.log("   Make sure you've updated users table with team_id");
      console.log();
      console.log("   Example SQL:");
      console.log(
        `   UPDATE users SET team_id = ${testTeamId}, is_available = true WHERE email = 'member@company.com';`
      );
      return;
    }

    console.log(`✅ Found ${teamMembers.length} team members:`);
    teamMembers.forEach((member, index) => {
      console.log(
        `   ${index + 1}. ${member.full_name || member.email} (${
          member.is_team_head ? "Team Head" : "Member"
        })`
      );
      console.log(
        `      User ID: ${member.user_id}, GLPI ID: ${
          member.glpi_user_id || "N/A"
        }`
      );
    });
    console.log();

    // Test 2: Calculate Workload for Each Member
    console.log("📊 TEST 2: Calculate Workload for Each Member");
    console.log("-".repeat(60));

    const membersWithWorkload = [];
    for (const member of teamMembers) {
      const userId = member.glpi_user_id || member.user_id;
      try {
        const workload = await workloadCalculator.calculateMemberWorkload(
          userId
        );
        membersWithWorkload.push({ ...member, workload });
        console.log(
          `✅ ${member.full_name || member.email}: Workload = ${workload}`
        );
      } catch (error) {
        console.log(
          `❌ ${member.full_name || member.email}: Error - ${error.message}`
        );
      }
    }
    console.log();

    // Test 3: Get Least Busy Member
    console.log("🎯 TEST 3: Get Least Busy Member");
    console.log("-".repeat(60));

    const leastBusy = await workloadCalculator.getLeastBusyMember(testTeamId);
    if (leastBusy) {
      console.log(
        `✅ Least Busy Member: ${leastBusy.full_name || leastBusy.email}`
      );
      console.log(`   Workload: ${leastBusy.workload}`);
      console.log(`   User ID: ${leastBusy.userId}`);
    } else {
      console.log("❌ No available members found");
    }
    console.log();

    // Test 4: Get Team Workload Stats
    console.log("📈 TEST 4: Get Team Workload Statistics");
    console.log("-".repeat(60));

    const stats = await workloadCalculator.getTeamWorkloadStats(testTeamId);
    console.log(`✅ Team ${testTeamId} Statistics:`);
    console.log(`   Total Members: ${stats.totalMembers}`);
    console.log(`   Available Members: ${stats.availableMembers}`);
    console.log(`   Total Workload: ${stats.totalWorkload}`);
    console.log(`   Average Workload: ${stats.averageWorkload}`);
    console.log();
    console.log("   Member Breakdown:");
    stats.members.forEach((member, index) => {
      console.log(
        `   ${index + 1}. ${member.full_name || member.email}: ${
          member.workload
        } workload`
      );
    });
    console.log();

    // Test 5: Find a Test Ticket to Assign
    console.log("🎫 TEST 5: Find Test Ticket for Assignment");
    console.log("-".repeat(60));

    // Find a ticket that:
    // - Has team assignment but no user assignment
    // - Status is "New" (1)
    const { data: unassignedTickets, error: ticketError } = await supabase
      .from("ticket_details")
      .select("id, name, _groups_assign_id, _users_id_assign, status_id")
      .eq("_groups_assign_id", testTeamId)
      .is("_users_id_assign", null)
      .eq("status_id", 1)
      .limit(1);

    if (ticketError) {
      console.log(`❌ Error finding test ticket: ${ticketError.message}`);
      console.log();
    } else if (!unassignedTickets || unassignedTickets.length === 0) {
      console.log("⚠️  No unassigned tickets found for testing");
      console.log("   Create a ticket via chatbot to test assignment");
      console.log();
    } else {
      const testTicket = unassignedTickets[0];
      console.log(
        `✅ Found test ticket: #${testTicket.id} - ${testTicket.name}`
      );
      console.log(
        `   Team: ${testTicket._groups_assign_id}, Status: ${testTicket.status_id}`
      );
      console.log();

      // Test 6: Assign Ticket
      console.log("👤 TEST 6: Assign Ticket to Team Member");
      console.log("-".repeat(60));

      try {
        const assignmentResult = await ticketAssignment.assignTicketToMember(
          testTicket.id,
          testTeamId
        );

        console.log("✅ Ticket assigned successfully!");
        console.log(`   Ticket ID: ${assignmentResult.ticketId}`);
        console.log(`   Assigned To: ${assignmentResult.assignedTo}`);
        console.log(
          `   Previous Assignee: ${assignmentResult.previousAssignee || "None"}`
        );
        console.log();

        // Test 7: Verify Assignment in Database
        console.log("🔍 TEST 7: Verify Assignment in Database");
        console.log("-".repeat(60));

        const { data: updatedTicket, error: verifyError } = await supabase
          .from("ticket_details")
          .select("id, _users_id_assign, status_id, status_label")
          .eq("id", testTicket.id)
          .single();

        if (verifyError) {
          console.log(`❌ Error verifying: ${verifyError.message}`);
        } else {
          console.log("✅ Ticket updated in database:");
          console.log(`   Assigned User: ${updatedTicket._users_id_assign}`);
          console.log(`   Status ID: ${updatedTicket.status_id}`);
          console.log(`   Status Label: ${updatedTicket.status_label}`);
        }
        console.log();

        // Test 8: Check Escalation History
        console.log("📝 TEST 8: Check Escalation History Log");
        console.log("-".repeat(60));

        const { data: escalationLog, error: logError } = await supabase
          .from("escalation_history")
          .select("*")
          .eq("ticket_id", testTicket.id)
          .order("created_at", { ascending: false })
          .limit(1);

        if (logError) {
          console.log(`❌ Error checking escalation log: ${logError.message}`);
        } else if (!escalationLog || escalationLog.length === 0) {
          console.log(
            "⚠️  No escalation log found (might be expected if table doesn't exist)"
          );
        } else {
          const log = escalationLog[0];
          console.log("✅ Escalation log found:");
          console.log(`   Type: ${log.escalation_type}`);
          console.log(`   From User: ${log.from_user_id || "System"}`);
          console.log(`   To User: ${log.to_user_id}`);
          console.log(`   Reason: ${log.reason || "N/A"}`);
          console.log(
            `   Created: ${new Date(log.created_at).toLocaleString()}`
          );
        }
        console.log();
      } catch (assignmentError) {
        console.log(`❌ Assignment failed: ${assignmentError.message}`);
        console.log();
      }
    }

    // Summary
    console.log("=".repeat(60));
    console.log("✅ PHASE 2 TEST COMPLETE");
    console.log("=".repeat(60));
    console.log();
    console.log("Next Steps:");
    console.log("1. Verify team members have team_id set in users table");
    console.log("2. Create a test ticket via chatbot");
    console.log("3. Check that ticket is automatically assigned");
    console.log("4. Verify assignment in Support Dashboard");
  } catch (error) {
    console.error("❌ Test failed with error:", error);
    console.error(error.stack);
  }
}

// Run tests
testPhase2()
  .then(() => {
    console.log("Test script completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });

