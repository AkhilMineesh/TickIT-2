/**
 * Test Reassignment Flow
 *
 * This script tests the reassignment functionality:
 * 1. Finds an admin user
 * 2. Finds an assigned ticket
 * 3. Finds available team members
 * 4. Tests reassignment API
 * 5. Verifies database changes
 */

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testReassignment() {
  console.log("🧪 Testing Reassignment Flow");
  console.log("=".repeat(70));
  console.log();

  try {
    // STEP 1: Find an admin user
    console.log("📋 STEP 1: Find Admin User");
    console.log("-".repeat(70));
    const { data: admins, error: adminError } = await supabase
      .from("users")
      .select("user_id, full_name, email, role, team_id, is_team_head")
      .in("role", ["admin", "super admin", "super_admin"])
      .limit(1)
      .single();

    if (adminError || !admins) {
      console.error("❌ No admin user found");
      console.error("   Error:", adminError?.message);
      console.log();
      console.log("💡 Fix: Create an admin user or check database");
      return;
    }

    const admin = admins;
    console.log("✅ Admin found:");
    console.log(`   User ID: ${admin.user_id}`);
    console.log(`   Name: ${admin.full_name}`);
    console.log(`   Email: ${admin.email}`);
    console.log(`   Role: ${admin.role}`);
    console.log(`   Team ID: ${admin.team_id || "None"}`);
    console.log();

    // STEP 2: Find an assigned ticket
    console.log("📋 STEP 2: Find Assigned Ticket");
    console.log("-".repeat(70));
    const { data: tickets, error: ticketError } = await supabase
      .from("ticket_details")
      .select(
        `
        id,
        name,
        _users_id_assign,
        _groups_assign_id,
        _groups_assign_label,
        status_id,
        status_label
      `
      )
      .not("_users_id_assign", "is", null)
      .in("status_id", [2, 3, 4]) // Processing, Planned, Pending
      .limit(1)
      .single();

    if (ticketError || !tickets) {
      console.error("❌ No assigned ticket found");
      console.error("   Error:", ticketError?.message);
      console.log();
      console.log("💡 Fix: Create a ticket and assign it to a team member");
      return;
    }

    const ticket = tickets;
    console.log("✅ Ticket found:");
    console.log(`   Ticket ID: ${ticket.id}`);
    console.log(`   Name: ${ticket.name?.substring(0, 50)}...`);
    console.log(`   Current Assignee: ${ticket._users_id_assign}`);
    console.log(`   Team ID: ${ticket._groups_assign_id}`);
    console.log(`   Team Label: ${ticket._groups_assign_label}`);
    console.log(`   Status: ${ticket.status_label}`);
    console.log();

    // STEP 3: Find available team members
    console.log("📋 STEP 3: Find Available Team Members");
    console.log("-".repeat(70));
    if (!ticket._groups_assign_id) {
      console.error("❌ Ticket has no team assigned");
      console.log("💡 Fix: Assign ticket to a team first");
      return;
    }

    const { data: teamMembers, error: membersError } = await supabase
      .from("users")
      .select("user_id, full_name, email, is_team_head, is_available")
      .eq("team_id", ticket._groups_assign_id)
      .eq("is_available", true);

    if (membersError || !teamMembers || teamMembers.length === 0) {
      console.error("❌ No available team members found");
      console.error("   Error:", membersError?.message);
      console.log("💡 Fix: Add team members to the ticket's team");
      return;
    }

    // Filter out current assignee
    const availableMembers = teamMembers.filter(
      (m) => m.user_id !== ticket._users_id_assign && m.user_id
    );

    if (availableMembers.length === 0) {
      console.error(
        "❌ No other team members available (only current assignee)"
      );
      console.log("💡 Fix: Add another team member to the team");
      return;
    }

    console.log(
      `✅ Found ${availableMembers.length} available team member(s):`
    );
    availableMembers.forEach((member, idx) => {
      console.log(
        `   ${idx + 1}. ${member.full_name || member.email} (${
          member.user_id
        })${member.is_team_head ? " [Team Head]" : ""}`
      );
    });
    console.log();

    // STEP 4: Test Reassignment API
    console.log("📋 STEP 4: Test Reassignment API");
    console.log("-".repeat(70));

    const newAssignee = availableMembers[0];
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    console.log(`   Ticket ID: ${ticket.id}`);
    console.log(`   From User: ${ticket._users_id_assign}`);
    console.log(
      `   To User: ${newAssignee.user_id} (${
        newAssignee.full_name || newAssignee.email
      })`
    );
    console.log(`   Reason: Testing reassignment flow`);
    console.log();

    const reassignResponse = await fetch(`${baseUrl}/api/tickets/reassign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticket_id: ticket.id,
        from_user_id: ticket._users_id_assign,
        to_user_id: newAssignee.user_id,
        reason: "Testing reassignment flow - automated test script",
      }),
    });

    const reassignData = await reassignResponse.json();

    if (!reassignResponse.ok || !reassignData.success) {
      console.error("❌ Reassignment failed");
      console.error("   Error:", reassignData.error);
      console.error("   Details:", reassignData.details);
      return;
    }

    console.log("✅ Reassignment successful!");
    console.log(`   New Assignee: ${reassignData.ticket?._users_id_assign}`);
    console.log(`   Ticket Status: ${reassignData.ticket?.status_label}`);
    console.log();

    // STEP 5: Verify Database Changes
    console.log("📋 STEP 5: Verify Database Changes");
    console.log("-".repeat(70));

    // Check ticket assignment
    const { data: updatedTicket, error: verifyError } = await supabase
      .from("ticket_details")
      .select("id, name, _users_id_assign, _groups_assign_id, updated_at")
      .eq("id", ticket.id)
      .single();

    if (verifyError) {
      console.error("❌ Error verifying ticket:", verifyError.message);
      return;
    }

    if (updatedTicket._users_id_assign === newAssignee.user_id) {
      console.log("✅ Ticket assignment updated correctly");
      console.log(`   New Assignee: ${updatedTicket._users_id_assign}`);
    } else {
      console.error("❌ Ticket assignment not updated");
      console.log(`   Expected: ${newAssignee.user_id}`);
      console.log(`   Got: ${updatedTicket._users_id_assign}`);
      return;
    }

    // Check escalation history
    const { data: escalation, error: escError } = await supabase
      .from("escalation_history")
      .select("*")
      .eq("ticket_id", ticket.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (escError) {
      console.warn(
        "⚠️  Could not verify escalation history:",
        escError.message
      );
    } else {
      if (escalation.action_type === "reassign") {
        console.log("✅ Escalation history recorded");
        console.log(`   Action: ${escalation.action_type}`);
        console.log(`   From: ${escalation.from_user_id}`);
        console.log(`   To: ${escalation.to_user_id}`);
        console.log(`   Reason: ${escalation.reason?.substring(0, 50)}...`);
      } else {
        console.warn(
          "⚠️  Escalation history found but action_type is not 'reassign'"
        );
      }
    }
    console.log();

    // Summary
    console.log("=".repeat(70));
    console.log("✅ REASSIGNMENT TEST PASSED!");
    console.log("=".repeat(70));
    console.log();
    console.log("Summary:");
    console.log(`   Ticket ID: ${ticket.id}`);
    console.log(`   Previous Assignee: ${ticket._users_id_assign}`);
    console.log(
      `   New Assignee: ${newAssignee.user_id} (${
        newAssignee.full_name || newAssignee.email
      })`
    );
    console.log();
    console.log("Next Steps:");
    console.log(
      "1. Log in as new assignee and verify ticket appears in Support Dashboard"
    );
    console.log(
      "2. Log in as old assignee and verify ticket no longer appears"
    );
    console.log("3. Test real-time updates (should appear within 30 seconds)");
  } catch (error) {
    console.error("❌ Test failed:", error);
    console.error("   Stack:", error.stack);
  }
}

// Run test
testReassignment()
  .then(() => {
    console.log();
    console.log("Test completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
