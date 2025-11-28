/**
 * Detailed Software Team Workload Check
 * Shows comprehensive workload information for each team member including:
 * - Total active tickets
 * - Tickets by status
 * - Tickets by source (GLPI vs SAP)
 * - Priority breakdown
 * - Workload score
 */

import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const TEAM_ID = 2; // Software Team

async function getMemberDetailedWorkload(userId) {
  // Get tickets from ticket_details (GLPI tickets)
  const { data: glpiTickets, error: glpiError } = await supabase
    .from("ticket_details")
    .select("id, priority_id, status_id, name")
    .eq("_users_id_assign", userId)
    .in("status_id", [2, 3, 4]); // Processing, Planned, Pending

  if (glpiError) {
    console.error("Error fetching GLPI tickets:", glpiError);
  }

  // Get tickets from solman_tickets (SAP tickets)
  const { data: sapTickets, error: sapError } = await supabase
    .from("solman_tickets")
    .select("id, priority, status, title")
    .eq("assigned_to", userId)
    .in("status", [
      "Processing",
      "Planned",
      "Pending",
      "Processing (assigned)",
      "New",
    ])
    .not("status", "is", null);

  if (sapError) {
    console.error("Error fetching SAP tickets:", sapError);
  }

  // Status mapping for GLPI tickets
  const statusMap = {
    2: "Processing",
    3: "Planned",
    4: "Pending",
  };

  // Count tickets by status (GLPI)
  const glpiByStatus = {};
  if (glpiTickets) {
    glpiTickets.forEach((ticket) => {
      const status = statusMap[ticket.status_id] || "Unknown";
      glpiByStatus[status] = (glpiByStatus[status] || 0) + 1;
    });
  }

  // Count tickets by status (SAP)
  const sapByStatus = {};
  if (sapTickets) {
    sapTickets.forEach((ticket) => {
      const status = ticket.status || "Unknown";
      sapByStatus[status] = (sapByStatus[status] || 0) + 1;
    });
  }

  // Priority mapping
  const priorityMap = {
    1: "Very Low",
    2: "Low",
    3: "Medium",
    4: "High",
    5: "Very High",
    6: "Major",
  };

  // Count by priority (GLPI)
  const glpiByPriority = {};
  if (glpiTickets) {
    glpiTickets.forEach((ticket) => {
      const priority = priorityMap[ticket.priority_id] || "Medium";
      glpiByPriority[priority] = (glpiByPriority[priority] || 0) + 1;
    });
  }

  // Count by priority (SAP)
  const sapByPriority = {};
  if (sapTickets) {
    sapTickets.forEach((ticket) => {
      const priority = ticket.priority || "Medium";
      sapByPriority[priority] = (sapByPriority[priority] || 0) + 1;
    });
  }

  // Calculate workload score
  const getPriorityWeight = (priorityId) => {
    const weights = {
      1: 0.5, // Very low
      2: 0.75, // Low
      3: 1.0, // Medium
      4: 1.5, // High
      5: 2.0, // Very high
      6: 3.0, // Major
    };
    return weights[priorityId] || 1.0;
  };

  const priorityTextMap = {
    "Very Low": 1,
    Low: 2,
    Medium: 3,
    High: 4,
    "Very High": 5,
    Major: 6,
    Critical: 6,
  };

  let workload = 0;
  if (glpiTickets) {
    glpiTickets.forEach((ticket) => {
      const weight = getPriorityWeight(ticket.priority_id || 3);
      workload += 1 * weight;
    });
  }
  if (sapTickets) {
    sapTickets.forEach((ticket) => {
      const priorityId = priorityTextMap[ticket.priority] || 3;
      const weight = getPriorityWeight(priorityId);
      workload += 1 * weight;
    });
  }

  return {
    totalTickets: (glpiTickets?.length || 0) + (sapTickets?.length || 0),
    glpiTickets: glpiTickets?.length || 0,
    sapTickets: sapTickets?.length || 0,
    glpiByStatus,
    sapByStatus,
    glpiByPriority,
    sapByPriority,
    workload: Math.round(workload * 100) / 100,
    allTickets: [
      ...(glpiTickets || []).map((t) => ({ ...t, source: "GLPI" })),
      ...(sapTickets || []).map((t) => ({ ...t, source: "SAP" })),
    ],
  };
}

async function checkSoftwareTeamWorkloadDetailed() {
  console.log("=".repeat(80));
  console.log("📊 SOFTWARE TEAM - DETAILED WORKLOAD REPORT");
  console.log("=".repeat(80));
  console.log();

  try {
    // Get all Software Team members
    const { data: members, error: membersError } = await supabase
      .from("users")
      .select(
        "user_id, full_name, email, role, team_id, is_available, is_team_head"
      )
      .eq("team_id", TEAM_ID)
      .order("is_team_head", { ascending: false })
      .order("full_name", { ascending: true });

    if (membersError) {
      console.error("❌ Error fetching team members:", membersError);
      return;
    }

    if (!members || members.length === 0) {
      console.log("⚠️  No Software Team members found!");
      console.log();
      console.log("💡 Make sure:");
      console.log("   - Users have team_id = 2 (Software Team)");
      console.log("   - Users exist in the users table");
      return;
    }

    console.log(`👥 Found ${members.length} Software Team member(s):\n`);

    // Get detailed workload for each member
    const membersWithWorkload = await Promise.all(
      members.map(async (member) => {
        const workloadData = await getMemberDetailedWorkload(member.user_id);
        return {
          ...member,
          ...workloadData,
        };
      })
    );

    // Sort by workload (descending)
    membersWithWorkload.sort((a, b) => b.workload - a.workload);

    // Display detailed information for each member
    membersWithWorkload.forEach((member, index) => {
      const role = member.is_team_head ? "👑 Team Head" : "👤 Member";
      const status = member.is_available ? "✅ Available" : "❌ Unavailable";
      const workloadBar = "█".repeat(
        Math.min(Math.floor(member.workload * 2), 60)
      );

      console.log("-".repeat(80));
      console.log(
        `${index + 1}. ${member.full_name || member.email || member.user_id}`
      );
      console.log(`   User ID: ${member.user_id}`);
      console.log(`   Email: ${member.email || "N/A"}`);
      console.log(`   Role: ${member.role || "N/A"} ${role}`);
      console.log(`   Status: ${status}`);
      console.log();
      console.log(`   📊 WORKLOAD SUMMARY:`);
      console.log(`   Total Active Tickets: ${member.totalTickets}`);
      console.log(`   Workload Score: ${member.workload.toFixed(2)}`);
      console.log(
        `   ${workloadBar} ${
          member.workload > 0 ? `(${member.workload.toFixed(2)})` : ""
        }`
      );
      console.log();

      if (member.totalTickets > 0) {
        console.log(`   📋 TICKET BREAKDOWN:`);
        console.log(`   GLPI Tickets: ${member.glpiTickets}`);
        console.log(`   SAP Tickets: ${member.sapTickets}`);
        console.log();

        if (Object.keys(member.glpiByStatus).length > 0) {
          console.log(`   📈 GLPI Tickets by Status:`);
          Object.entries(member.glpiByStatus).forEach(([status, count]) => {
            console.log(`      - ${status}: ${count}`);
          });
          console.log();
        }

        if (Object.keys(member.sapByStatus).length > 0) {
          console.log(`   📈 SAP Tickets by Status:`);
          Object.entries(member.sapByStatus).forEach(([status, count]) => {
            console.log(`      - ${status}: ${count}`);
          });
          console.log();
        }

        if (Object.keys(member.glpiByPriority).length > 0) {
          console.log(`   ⚡ GLPI Tickets by Priority:`);
          Object.entries(member.glpiByPriority)
            .sort((a, b) => {
              const order = [
                "Major",
                "Very High",
                "High",
                "Medium",
                "Low",
                "Very Low",
              ];
              return order.indexOf(a[0]) - order.indexOf(b[0]);
            })
            .forEach(([priority, count]) => {
              console.log(`      - ${priority}: ${count}`);
            });
          console.log();
        }

        if (Object.keys(member.sapByPriority).length > 0) {
          console.log(`   ⚡ SAP Tickets by Priority:`);
          Object.entries(member.sapByPriority)
            .sort((a, b) => {
              const order = [
                "Major",
                "Very High",
                "High",
                "Medium",
                "Low",
                "Very Low",
              ];
              return order.indexOf(a[0]) - order.indexOf(b[0]);
            })
            .forEach(([priority, count]) => {
              console.log(`      - ${priority}: ${count}`);
            });
          console.log();
        }
      } else {
        console.log(`   ✅ No active tickets - ready for new assignments!`);
        console.log();
      }
    });

    // Summary statistics
    console.log("=".repeat(80));
    console.log("📈 TEAM SUMMARY");
    console.log("=".repeat(80));
    console.log();

    const totalTickets = membersWithWorkload.reduce(
      (sum, m) => sum + m.totalTickets,
      0
    );
    const totalWorkload = membersWithWorkload.reduce(
      (sum, m) => sum + m.workload,
      0
    );
    const avgWorkload =
      membersWithWorkload.length > 0
        ? totalWorkload / membersWithWorkload.length
        : 0;
    const availableMembers = membersWithWorkload.filter(
      (m) => m.is_available
    ).length;

    const mostBusy = membersWithWorkload[0];
    const leastBusy = membersWithWorkload[membersWithWorkload.length - 1];

    console.log(`Total Team Members: ${members.length}`);
    console.log(`Available Members: ${availableMembers}`);
    console.log(`Total Active Tickets: ${totalTickets}`);
    console.log(`Total Workload Score: ${totalWorkload.toFixed(2)}`);
    console.log(`Average Workload: ${avgWorkload.toFixed(2)}`);
    console.log();
    console.log(`Most Busy: ${mostBusy.full_name || mostBusy.email}`);
    console.log(`   - Tickets: ${mostBusy.totalTickets}`);
    console.log(`   - Workload: ${mostBusy.workload.toFixed(2)}`);
    console.log();
    console.log(`Least Busy: ${leastBusy.full_name || leastBusy.email}`);
    console.log(`   - Tickets: ${leastBusy.totalTickets}`);
    console.log(`   - Workload: ${leastBusy.workload.toFixed(2)}`);
    console.log();

    if (totalTickets === 0) {
      console.log("✅ All members have zero workload - ready for new tickets!");
    }

    console.log("=".repeat(80));
    console.log("✅ Report complete!");
  } catch (error) {
    console.error("❌ Error:", error);
    console.error("   Stack:", error.stack);
  }
}

checkSoftwareTeamWorkloadDetailed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
