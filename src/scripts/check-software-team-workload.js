/**
 * Check Software Team Workload
 * Shows current workload distribution for all team members
 */

import "dotenv/config";
import { workloadCalculator } from "../services/workload-calculator.service.js";

const TEAM_ID = 2; // Software Team

async function checkSoftwareTeamWorkload() {
  console.log("=".repeat(70));
  console.log("📊 SOFTWARE TEAM WORKLOAD REPORT");
  console.log("=".repeat(70));
  console.log();

  try {
    // Get team workload statistics
    const stats = await workloadCalculator.getTeamWorkloadStats(TEAM_ID);

    console.log(`🏢 Team: Software Team (ID: ${TEAM_ID})`);
    console.log(`   Total Members: ${stats.totalMembers}`);
    console.log(`   Available Members: ${stats.availableMembers}`);
    console.log(`   Total Team Workload: ${stats.totalWorkload}`);
    console.log(`   Average Workload: ${stats.averageWorkload.toFixed(2)}`);
    console.log();

    if (stats.members && stats.members.length > 0) {
      console.log("👥 Member Workload Breakdown:");
      console.log("-".repeat(70));

      // Sort by workload (descending)
      const sortedMembers = [...stats.members].sort(
        (a, b) => b.workload - a.workload
      );

      sortedMembers.forEach((member, index) => {
        const workloadBar = "█".repeat(
          Math.min(Math.floor(member.workload * 2), 50)
        );
        const status = member.is_available ? "✅ Available" : "❌ Unavailable";
        const role = member.is_team_head ? "👑 Team Head" : "👤 Member";
        const roleLabel = member.role || "N/A";

        console.log();
        console.log(`${index + 1}. ${member.full_name || member.email}`);
        console.log(`   User ID: ${member.user_id}`);
        console.log(`   Role: ${roleLabel} ${role}`);
        console.log(`   Status: ${status}`);
        console.log(`   Workload: ${member.workload.toFixed(2)}`);
        console.log(
          `   ${workloadBar} ${
            member.workload > 0 ? `(${member.workload.toFixed(2)})` : ""
          }`
        );
      });

      console.log();
      console.log("-".repeat(70));

      // Find least busy member
      const leastBusy = sortedMembers[sortedMembers.length - 1];
      const mostBusy = sortedMembers[0];

      console.log();
      console.log("📈 Summary:");
      console.log(
        `   Least Busy: ${
          leastBusy.full_name || leastBusy.email
        } (workload: ${leastBusy.workload.toFixed(2)})`
      );
      console.log(
        `   Most Busy: ${
          mostBusy.full_name || mostBusy.email
        } (workload: ${mostBusy.workload.toFixed(2)})`
      );

      if (leastBusy.workload === 0 && mostBusy.workload === 0) {
        console.log();
        console.log(
          "   ✅ All members have zero workload - ready for new tickets!"
        );
      }
    } else {
      console.log("⚠️  No team members found or no members are available.");
      console.log();
      console.log("💡 Make sure:");
      console.log("   - Team members have role = 'support employee'");
      console.log("   - Team members have is_available = true");
      console.log("   - Team members have team_id = 2");
    }

    console.log();
    console.log("=".repeat(70));
    console.log("✅ Report complete!");
  } catch (error) {
    console.error("❌ Error:", error);
    console.error("   Stack:", error.stack);
  }
}

checkSoftwareTeamWorkload()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
