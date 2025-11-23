// Toggle SLA between 24/7 Test Mode and Production Mode (Mon-Fri, 9-5)
// Usage:
//   node src/scripts/toggle-sla-test-mode.js test    (enable 24/7 including weekends)
//   node src/scripts/toggle-sla-test-mode.js prod    (restore Mon-Fri, 9-5)
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = join(__dirname, "../../.env");
dotenv.config({ path: envPath });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const mode = process.argv[2]?.toLowerCase();

async function toggleSlaMode() {
  if (!mode || !["test", "prod"].includes(mode)) {
    console.log("\n❌ Invalid mode. Usage:");
    console.log(
      "   node toggle-sla-test-mode.js test    (enable 24/7 including weekends)"
    );
    console.log(
      "   node toggle-sla-test-mode.js prod    (restore Mon-Fri, 9-5)\n"
    );
    process.exit(1);
  }

  try {
    // Get current SLA definitions
    const { data: slaDefs, error: fetchError } = await supabase
      .from("sla_definitions")
      .select("*")
      .eq("is_active", true);

    if (fetchError) {
      console.error("❌ Error fetching SLA definitions:", fetchError.message);
      process.exit(1);
    }

    if (!slaDefs || slaDefs.length === 0) {
      console.log("❌ No active SLA definitions found");
      process.exit(1);
    }

    console.log(`\n📋 Found ${slaDefs.length} active SLA definition(s)\n`);

    if (mode === "test") {
      // Enable 24/7 including weekends
      console.log("🔄 Enabling 24/7 Test Mode (including weekends)...\n");

      for (const sla of slaDefs) {
        const { error: updateError } = await supabase
          .from("sla_definitions")
          .update({
            business_days: [1, 2, 3, 4, 5, 6, 7], // All days
            business_hours_start: 0, // Midnight
            business_hours_end: 24, // End of day (24/7)
            description:
              sla.description?.replace(
                " [TEST MODE: 24/7 including weekends]",
                ""
              ) + " [TEST MODE: 24/7 including weekends]",
            updated_at: new Date().toISOString(),
          })
          .eq("id", sla.id);

        if (updateError) {
          console.error(`❌ Error updating ${sla.name}:`, updateError.message);
        } else {
          console.log(`✅ Updated: ${sla.name}`);
          console.log(
            `   Business Days: ${[1, 2, 3, 4, 5, 6, 7].join(", ")} (Mon-Sun)`
          );
          console.log(`   Business Hours: 0:00 - 24:00 (24/7)\n`);
        }
      }

      console.log("✅ All SLA definitions updated to 24/7 Test Mode!");
      console.log(
        "\n⚠️  NOTE: Existing tickets will keep their current deadlines."
      );
      console.log("   New tickets will use the 24/7 schedule.\n");
    } else if (mode === "prod") {
      // Restore Mon-Fri, 9-5
      console.log("🔄 Restoring Production Mode (Mon-Fri, 9 AM - 5 PM)...\n");

      for (const sla of slaDefs) {
        const { error: updateError } = await supabase
          .from("sla_definitions")
          .update({
            business_days: [1, 2, 3, 4, 5], // Mon-Fri only
            business_hours_start: 9, // 9 AM
            business_hours_end: 17, // 5 PM
            description: sla.description?.replace(
              " [TEST MODE: 24/7 including weekends]",
              ""
            ),
            updated_at: new Date().toISOString(),
          })
          .eq("id", sla.id);

        if (updateError) {
          console.error(`❌ Error updating ${sla.name}:`, updateError.message);
        } else {
          console.log(`✅ Updated: ${sla.name}`);
          console.log(
            `   Business Days: ${[1, 2, 3, 4, 5].join(", ")} (Mon-Fri)`
          );
          console.log(`   Business Hours: 9:00 - 17:00\n`);
        }
      }

      console.log("✅ All SLA definitions restored to Production Mode!");
      console.log(
        "\n⚠️  NOTE: Existing tickets will keep their current deadlines."
      );
      console.log("   New tickets will use the Mon-Fri, 9-5 schedule.\n");
    }

    // Show current status
    console.log("📊 Current SLA Definitions:");
    const { data: updatedDefs } = await supabase
      .from("sla_definitions")
      .select(
        "id, name, business_days, business_hours_start, business_hours_end"
      )
      .eq("is_active", true);

    updatedDefs?.forEach((def) => {
      console.log(`\n   ${def.name}:`);
      console.log(`   - Days: [${def.business_days.join(", ")}]`);
      console.log(
        `   - Hours: ${def.business_hours_start}:00 - ${def.business_hours_end}:00`
      );
    });
    console.log();
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

toggleSlaMode();
