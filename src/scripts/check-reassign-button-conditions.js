/**
 * Check Reassign Button Conditions
 * Analyzes why reassign buttons appear for some tickets but not others
 */

import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkReassignButtonConditions() {
  console.log("=".repeat(70));
  console.log("🔍 ANALYZING REASSIGN BUTTON CONDITIONS");
  console.log("=".repeat(70));
  console.log();

  try {
    // Fetch all tickets with assignees
    const { data: tickets, error: ticketsError } = await supabase
      .from("ticket_details")
      .select(
        "id, name, status_id, status_label, _users_id_assign, created_at, updated_at"
      )
      .not("_users_id_assign", "is", null)
      .order("id", { ascending: false });

    if (ticketsError) {
      console.error("❌ Error fetching tickets:", ticketsError);
      return;
    }

    console.log(`📊 Found ${tickets.length} tickets with assignees`);
    console.log();

    // Fetch SLA tracking data for all tickets
    const ticketIds = tickets.map((t) => t.id);
    const { data: slaTracking, error: slaError } = await supabase
      .from("sla_tracking")
      .select(
        "ticket_id, response_deadline, response_status, responded_at, resolution_deadline, resolution_status, resolved_at"
      )
      .in("ticket_id", ticketIds);

    if (slaError) {
      console.error("❌ Error fetching SLA tracking:", slaError);
      return;
    }

    // Create a map of ticket_id -> SLA tracking
    const slaMap = {};
    slaTracking.forEach((tracking) => {
      slaMap[tracking.ticket_id] = tracking;
    });

    // Fetch reassignment history
    const { data: reassignments, error: reassignError } = await supabase
      .from("escalation_history")
      .select("ticket_id, created_at")
      .eq("escalation_type", "reassign")
      .in("ticket_id", ticketIds)
      .order("created_at", { ascending: false });

    if (reassignError) {
      console.error("❌ Error fetching reassignments:", reassignError);
    }

    // Create a map of ticket_id -> has been reassigned
    const reassignedMap = {};
    reassignments.forEach((r) => {
      if (!reassignedMap[r.ticket_id]) {
        reassignedMap[r.ticket_id] = true;
      }
    });

    console.log("📋 TICKET ANALYSIS:");
    console.log("-".repeat(70));

    let reassignableCount = 0;
    let notReassignableCount = 0;

    tickets.forEach((ticket) => {
      const tracking = slaMap[ticket.id];
      const hasBeenReassigned = reassignedMap[ticket.id] || false;
      const isSolvedOrClosed = ticket.status_id === 5 || ticket.status_id === 6;

      // Check conditions for reassign button
      const conditions = {
        hasAssignee: !!ticket._users_id_assign,
        notSolvedOrClosed: !isSolvedOrClosed,
        notReassigned: !hasBeenReassigned,
        hasSlaTracking: !!tracking,
        slaBreached: false,
        reason: "",
      };

      // Check if SLA is breached
      if (tracking) {
        if (tracking.response_status === "breached") {
          conditions.slaBreached = true;
          conditions.reason = "SLA status = 'breached'";
        } else if (tracking.response_deadline && !tracking.responded_at) {
          const now = new Date();
          const deadline = new Date(tracking.response_deadline);
          if (now > deadline) {
            conditions.slaBreached = true;
            conditions.reason = `Deadline passed (${deadline.toLocaleString()})`;
          }
        }
      } else {
        // Fallback: check if ticket is old enough (2 hours)
        const created = new Date(ticket.created_at);
        const now = new Date();
        const hoursSinceCreation = (now - created) / (1000 * 60 * 60);
        if (hoursSinceCreation > 2) {
          conditions.slaBreached = true;
          conditions.reason = `No SLA tracking, but ticket is ${hoursSinceCreation.toFixed(
            1
          )}h old (fallback)`;
        } else {
          conditions.reason = `No SLA tracking, ticket is only ${hoursSinceCreation.toFixed(
            1
          )}h old`;
        }
      }

      const shouldShowReassign =
        conditions.hasAssignee &&
        conditions.notSolvedOrClosed &&
        conditions.notReassigned &&
        conditions.slaBreached;

      if (shouldShowReassign) {
        reassignableCount++;
      } else {
        notReassignableCount++;
      }

      // Only show tickets that should have reassign button or are close
      if (
        shouldShowReassign ||
        (!conditions.slaBreached && conditions.hasAssignee && !isSolvedOrClosed)
      ) {
        console.log();
        console.log(`Ticket #${ticket.id}: ${ticket.name}`);
        console.log(`  Status: ${ticket.status_label} (${ticket.status_id})`);
        console.log(`  Assigned To: ${ticket._users_id_assign}`);
        console.log(
          `  Created: ${new Date(ticket.created_at).toLocaleString()}`
        );
        console.log(`  Conditions:`);
        console.log(`    ✓ Has Assignee: ${conditions.hasAssignee}`);
        console.log(`    ✓ Not Solved/Closed: ${conditions.notSolvedOrClosed}`);
        console.log(`    ✓ Not Reassigned: ${conditions.notReassigned}`);
        console.log(
          `    ${conditions.hasSlaTracking ? "✓" : "✗"} Has SLA Tracking: ${
            conditions.hasSlaTracking
          }`
        );
        console.log(
          `    ${conditions.slaBreached ? "✓" : "✗"} SLA Breached: ${
            conditions.slaBreached
          }`
        );
        if (conditions.reason) {
          console.log(`    Reason: ${conditions.reason}`);
        }
        if (tracking) {
          console.log(`  SLA Details:`);
          console.log(
            `    Response Status: ${tracking.response_status || "N/A"}`
          );
          console.log(
            `    Response Deadline: ${
              tracking.response_deadline
                ? new Date(tracking.response_deadline).toLocaleString()
                : "N/A"
            }`
          );
          console.log(
            `    Responded At: ${
              tracking.responded_at
                ? new Date(tracking.responded_at).toLocaleString()
                : "Not responded"
            }`
          );
        }
        console.log(
          `  ${
            shouldShowReassign
              ? "✅ SHOWS REASSIGN BUTTON"
              : "❌ NO REASSIGN BUTTON"
          }`
        );
      }
    });

    console.log();
    console.log("=".repeat(70));
    console.log("📈 SUMMARY:");
    console.log(
      `  Tickets that SHOULD show Reassign button: ${reassignableCount}`
    );
    console.log(
      `  Tickets that should NOT show Reassign button: ${notReassignableCount}`
    );
    console.log(`  Total tickets with assignees: ${tickets.length}`);
    console.log();
    console.log("💡 Reassign button appears when ALL of these are true:");
    console.log("   1. Ticket has an assignee (_users_id_assign is not null)");
    console.log("   2. Ticket is not Solved (5) or Closed (6)");
    console.log("   3. Ticket has NOT been previously reassigned");
    console.log(
      "   4. Response SLA is breached (status='breached' OR deadline passed without response)"
    );
    console.log();
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

checkReassignButtonConditions()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
