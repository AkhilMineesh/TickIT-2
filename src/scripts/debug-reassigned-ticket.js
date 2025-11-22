/**
 * Debug Reassigned Ticket
 *
 * This script helps debug why a reassigned ticket isn't showing in Support Dashboard
 */

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function debugReassignedTicket() {
  console.log("🔍 Debugging Reassigned Ticket");
  console.log("=".repeat(70));
  console.log();

  try {
    // Get user info
    const userId = process.argv[2] || "test_member_1";
    console.log(`📋 Checking for user: ${userId}`);
    console.log();

    // Check user exists
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (userError || !user) {
      console.error("❌ User not found:", userId);
      console.error("   Error:", userError?.message);
      console.log();
      console.log("💡 Available users in Software Team:");
      const { data: allUsers } = await supabase
        .from("users")
        .select("user_id, full_name, email, role, team_id")
        .eq("team_id", 2);
      allUsers?.forEach((u) => {
        console.log(`   - ${u.user_id} (${u.full_name}) - ${u.role}`);
      });
      return;
    }

    console.log("✅ User found:");
    console.log(`   User ID: ${user.user_id}`);
    console.log(`   Name: ${user.full_name}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   Team ID: ${user.team_id}`);
    console.log();

    // Check tickets assigned to this user
    console.log("📋 Checking tickets assigned to this user...");
    const { data: assignedTickets, error: ticketsError } = await supabase
      .from("ticket_details")
      .select("*")
      .eq("_users_id_assign", user.user_id);

    if (ticketsError) {
      console.error("❌ Error fetching tickets:", ticketsError);
      return;
    }

    console.log(
      `✅ Found ${assignedTickets?.length || 0} ticket(s) assigned to ${
        user.user_id
      }`
    );
    console.log();

    if (!assignedTickets || assignedTickets.length === 0) {
      console.log("⚠️  No tickets assigned to this user");
      console.log();
      console.log("💡 Checking recent reassignments...");

      // Check escalation history
      const { data: recentReassignments } = await supabase
        .from("escalation_history")
        .select("*")
        .eq("to_user_id", user.user_id)
        .order("created_at", { ascending: false })
        .limit(5);

      if (recentReassignments && recentReassignments.length > 0) {
        console.log(
          `   Found ${recentReassignments.length} recent reassignment(s):`
        );
        recentReassignments.forEach((r) => {
          console.log(
            `   - Ticket #${r.ticket_id} reassigned at ${r.created_at}`
          );
          console.log(`     From: ${r.from_user_id}`);
          console.log(`     To: ${r.to_user_id}`);
          console.log(`     Reason: ${r.reason}`);
        });
      } else {
        console.log("   No recent reassignments found");
      }
      return;
    }

    // Show assigned tickets
    console.log("📋 Assigned Tickets:");
    console.log("-".repeat(70));
    assignedTickets.forEach((ticket, idx) => {
      console.log(`${idx + 1}. Ticket #${ticket.id}`);
      console.log(`   Name: ${ticket.name}`);
      console.log(
        `   Status: ${ticket.status_label} (ID: ${ticket.status_id})`
      );
      console.log(`   Assigned to: ${ticket._users_id_assign}`);
      console.log(`   Created: ${ticket.created_at}`);
      console.log(`   Updated: ${ticket.updated_at}`);
      console.log();
    });

    // Check which tickets should appear in Support Dashboard
    console.log("📋 Tickets that should appear in Support Dashboard:");
    console.log("   (Status must be: Processing, Planned, Pending, or Solved)");
    console.log("-".repeat(70));

    const visibleTickets = assignedTickets.filter((t) =>
      [2, 3, 4, 5].includes(t.status_id)
    );
    const hiddenTickets = assignedTickets.filter(
      (t) => ![2, 3, 4, 5].includes(t.status_id)
    );

    if (visibleTickets.length > 0) {
      console.log(`✅ ${visibleTickets.length} ticket(s) should be visible:`);
      visibleTickets.forEach((t) => {
        console.log(`   - Ticket #${t.id}: ${t.name} (${t.status_label})`);
      });
    } else {
      console.log("⚠️  No tickets match the visibility criteria");
    }

    if (hiddenTickets.length > 0) {
      console.log();
      console.log(
        `⚠️  ${hiddenTickets.length} ticket(s) are hidden (wrong status):`
      );
      hiddenTickets.forEach((t) => {
        console.log(
          `   - Ticket #${t.id}: ${t.name} (${t.status_label} - ID: ${t.status_id})`
        );
      });
    }

    console.log();
    console.log("💡 Support Dashboard Query:");
    console.log(`   SELECT * FROM ticket_details`);
    console.log(`   WHERE _users_id_assign = '${user.user_id}'`);
    console.log(`   AND status_id IN (2, 3, 4, 5)`);
    console.log(`   ORDER BY created_at DESC;`);
  } catch (error) {
    console.error("❌ Error:", error);
    console.error("   Stack:", error.stack);
  }
}

// Run script
const userId = process.argv[2];
debugReassignedTicket(userId)
  .then(() => {
    console.log();
    console.log("Debug completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
