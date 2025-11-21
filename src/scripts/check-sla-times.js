// Quick script to check and update SLA times in database
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" });

const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAndUpdateSlaTimes() {
  console.log("🔍 Checking SLA definitions...\n");

  try {
    // Get current SLA definitions
    const { data: slas, error } = await supabase
      .from("sla_definitions")
      .select("*")
      .eq("is_active", true);

    if (error) {
      console.error("❌ Error fetching SLAs:", error.message);
      return;
    }

    console.log("Current SLA Definitions:");
    slas.forEach((sla) => {
      console.log(`  - ${sla.name}:`);
      console.log(`    Response: ${sla.response_time} minutes`);
      console.log(`    Resolution: ${sla.resolution_time} minutes`);
      console.log(`    Description: ${sla.description}\n`);
    });

    // Update to 1 minute response, 2 minutes resolution
    console.log("🔄 Updating SLA times to 1min/2min...\n");

    const { data: updated, error: updateError } = await supabase
      .from("sla_definitions")
      .update({
        response_time: 1,
        resolution_time: 2,
        description: (row) =>
          `${row.name} (TEST: 1min response, 2min resolution)`,
      })
      .eq("is_active", true)
      .select();

    if (updateError) {
      console.error("❌ Error updating SLAs:", updateError.message);
      return;
    }

    console.log("✅ Updated SLA Definitions:");
    updated.forEach((sla) => {
      console.log(`  - ${sla.name}:`);
      console.log(`    Response: ${sla.response_time} minutes`);
      console.log(`    Resolution: ${sla.resolution_time} minutes\n`);
    });

    console.log("✅ SLA times updated successfully!");
    console.log(
      "\n⚠️  Note: Existing tickets will still use their original SLA."
    );
    console.log("   Create a new ticket to test with the updated SLA times.");
  } catch (error) {
    console.error("\n❌ Error:", error.message);
    console.error(error.stack);
  }
}

checkAndUpdateSlaTimes()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Fatal error:", error);
    process.exit(1);
  });


