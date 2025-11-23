// Process SLA for a specific ticket
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { slaEngine } from "../services/sla-engine.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "../../.env") });

const ticketId = process.argv[2];

if (!ticketId) {
  console.log("Usage: node process-ticket-sla.js <ticket_id>");
  process.exit(1);
}

async function processSla() {
  console.log(`🎯 Processing SLA for ticket #${ticketId}...\n`);

  try {
    const result = await slaEngine.processTicketSla(parseInt(ticketId));

    if (result) {
      console.log("✅ SLA processed successfully!\n");
      console.log("📊 SLA Details:");
      console.log(`   Response Deadline: ${result.response_deadline || "N/A"}`);
      console.log(
        `   Resolution Deadline: ${result.resolution_deadline || "N/A"}`
      );
      console.log(`   Response Status: ${result.response_status}`);
      console.log(`   Resolution Status: ${result.resolution_status}`);
      console.log(
        `   Time Remaining (Response): ${
          result.time_remaining_response || "N/A"
        } minutes`
      );
      console.log(
        `   Time Remaining (Resolution): ${
          result.time_remaining_resolution || "N/A"
        } minutes`
      );

      if (result.sla_definitions) {
        console.log(`\n   SLA Definition: ${result.sla_definitions.name}`);
        console.log(
          `   Business Days: [${
            result.sla_definitions.business_days?.join(", ") || "N/A"
          }]`
        );
        console.log(
          `   Business Hours: ${
            result.sla_definitions.business_hours_start || 0
          }:00 - ${result.sla_definitions.business_hours_end || 24}:00`
        );
      }
    } else {
      console.log("❌ Failed to process SLA");
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

processSla();
