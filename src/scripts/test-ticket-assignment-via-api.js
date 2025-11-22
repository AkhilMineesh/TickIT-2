import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { workloadCalculator } from "../services/workload-calculator.service.js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Test Ticket Assignment via Chat API
 * Creates a ticket through the chat API endpoint which goes through the full pipeline
 */

async function testTicketAssignmentViaAPI() {
  console.log("=".repeat(70));
  console.log("🧪 TEST: Ticket Auto-Assignment via Chat API");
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

    // Step 3: Create ticket via Chat API
    console.log("🎫 STEP 3: Create Ticket via Chat API");
    console.log("-".repeat(70));

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const testMessage =
      "I need help installing Microsoft Office on my computer. The installation keeps failing with an error message.";

    console.log(`Sending request to: ${baseUrl}/api/chatreq`);
    console.log(`Message: "${testMessage}"`);
    console.log();

    const apiResponse = await fetch(`${baseUrl}/api/chatreq`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: testMessage,
        source: "chat",
        userEmail: "test.user@company.com",
      }),
    });

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      console.error("❌ API Error:", apiResponse.status, errorText);
      return;
    }

    const apiResult = await apiResponse.json();
    console.log("✅ API Response received");
    console.log(`   Success: ${apiResult.success || "N/A"}`);
    console.log(`   Action: ${apiResult.action || "N/A"}`);
    console.log();

    // Step 4: Find the created ticket
    console.log("🔍 STEP 4: Find Created Ticket");
    console.log("-".repeat(70));

    // Wait a moment for ticket to be created
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Find the most recent ticket for Software Team
    const { data: recentTickets, error: ticketError } = await supabase
      .from("ticket_details")
      .select(
        "id, name, _users_id_assign, status_id, status_label, _groups_assign_id, created_at"
      )
      .eq("_groups_assign_id", testTeamId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (ticketError) {
      console.error("❌ Error finding ticket:", ticketError);
      return;
    }

    if (!recentTickets || recentTickets.length === 0) {
      console.log(
        "⚠️  No ticket found. The ticket may not have been created yet."
      );
      console.log("   Try running the test again or check the API response.");
      return;
    }

    const createdTicket = recentTickets[0];
    console.log(`✅ Found ticket: #${createdTicket.id}`);
    console.log(`   Name: ${createdTicket.name}`);
    console.log(`   Status: ${createdTicket.status_label}`);
    console.log(
      `   Assigned To: ${createdTicket._users_id_assign || "Not assigned yet"}`
    );
    console.log();

    // Step 5: Verify assignment
    console.log("🔍 STEP 5: Verify Assignment");
    console.log("-".repeat(70));

    if (!createdTicket._users_id_assign) {
      console.log("⚠️  Ticket not assigned yet. Waiting 3 seconds...");
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Check again
      const { data: updatedTicket } = await supabase
        .from("ticket_details")
        .select("id, name, _users_id_assign, status_id, status_label")
        .eq("id", createdTicket.id)
        .single();

      if (updatedTicket && updatedTicket._users_id_assign) {
        createdTicket._users_id_assign = updatedTicket._users_id_assign;
        createdTicket.status_label = updatedTicket.status_label;
      }
    }

    const assignedCorrectly =
      createdTicket._users_id_assign === leastBusy.userId;
    console.log(
      assignedCorrectly ? "✅ ASSIGNMENT CORRECT!" : "❌ ASSIGNMENT MISMATCH!"
    );
    console.log(
      `   Ticket #${createdTicket.id} assigned to: ${
        createdTicket._users_id_assign || "Not assigned"
      }`
    );
    console.log(`   Expected: ${leastBusy.userId}`);
    console.log(`   Status: ${createdTicket.status_label}`);
    console.log();

    if (assignedCorrectly) {
      console.log("🎉 SUCCESS! Ticket was assigned to the least busy member!");
    } else if (!createdTicket._users_id_assign) {
      console.log("⚠️  Ticket was created but not yet assigned.");
      console.log("   This might happen if assignment happens asynchronously.");
      console.log("   Check the ticket again in a few seconds.");
    } else {
      console.log("⚠️  Ticket was assigned, but not to the expected member.");
      console.log("   This might be okay if workload changed between steps.");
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
        member.user_id === createdTicket._users_id_assign ||
        member.glpi_user_id === createdTicket._users_id_assign;
      console.log(
        `   ${index + 1}. ${member.full_name || member.email}: ${
          member.workload
        } workload${isAssigned ? " ⬆️ (just assigned)" : ""}`
      );
    });
    console.log();

    // Step 7: Check escalation history
    if (createdTicket._users_id_assign) {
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
    }

    // Summary
    console.log("=".repeat(70));
    console.log("✅ TEST COMPLETE");
    console.log("=".repeat(70));
    console.log();
    console.log("Summary:");
    console.log(`   Ticket #${createdTicket.id} created via Chat API`);
    console.log(
      `   Assigned to: ${createdTicket._users_id_assign || "Not assigned yet"}`
    );
    console.log(`   Expected: ${leastBusy.userId}`);
    console.log(`   Status: ${createdTicket.status_label}`);
    console.log();
    console.log("Next Steps:");
    console.log(
      "1. Check Support Dashboard - assigned member should see the ticket"
    );
    console.log(
      "2. Create another ticket - should assign to next least busy member"
    );
    console.log("3. Verify workload distribution is working correctly");
    console.log();
    console.log(
      `🔗 View ticket in Admin Dashboard: /admin (Ticket #${createdTicket.id})`
    );
  } catch (error) {
    console.error("❌ Test failed:", error);
    console.error(error.stack);
  }
}

testTicketAssignmentViaAPI()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });

