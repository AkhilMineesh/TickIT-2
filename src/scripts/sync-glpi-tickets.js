/**
 * GLPI Ticket Sync Script
 *
 * This script uses the new GLPI polling service to sync tickets from GLPI to Supabase.
 * Can be run manually or via cron.
 *
 * Usage:
 *   node src/scripts/sync-glpi-tickets.js
 *   node src/scripts/sync-glpi-tickets.js --since-minutes 60
 *   node src/scripts/sync-glpi-tickets.js --max-tickets 500
 *   node src/scripts/sync-glpi-tickets.js --batch-size 50
 *   node src/scripts/sync-glpi-tickets.js --ticket-id 81
 *
 * Legacy options (for backward compatibility):
 *   node src/scripts/sync-glpi-tickets.js --since "2024-01-01T00:00:00Z"
 *   node src/scripts/sync-glpi-tickets.js --limit 50
 */

import dotenv from "dotenv";
import { join } from "path";

// Load environment variables FIRST, before importing any modules that need them
const envPath = join(process.cwd(), ".env.local");
dotenv.config({ path: envPath });
if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  dotenv.config(); // Loads .env
}

// Now import services that depend on environment variables
import { glpiPollingService } from "../services/glpi-polling.service.js";

// Validate environment variables
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("❌ Missing required environment variables!");
  console.error("Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

if (!process.env.GLPI_BASE_URL || !process.env.GLPI_APP_TOKEN || !process.env.GLPI_USER_TOKEN) {
  console.error("❌ Missing GLPI environment variables!");
  console.error("Required: GLPI_BASE_URL, GLPI_APP_TOKEN, GLPI_USER_TOKEN");
  process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);

  // Parse arguments
  const ticketIdArg = args.find((arg) => arg.startsWith("--ticket-id="));
  const sinceMinutesArg = args.find((arg) => arg.startsWith("--since-minutes="));
  const maxTicketsArg = args.find((arg) => arg.startsWith("--max-tickets="));
  const batchSizeArg = args.find((arg) => arg.startsWith("--batch-size="));
  
  // Legacy arguments (for backward compatibility)
  const sinceArg = args.find((arg) => arg.startsWith("--since="));
  const limitArg = args.find((arg) => arg.startsWith("--limit="));

  // If ticket ID is specified, sync only that ticket
  if (ticketIdArg) {
    const ticketId = parseInt(ticketIdArg.split("=")[1]);
    
    if (isNaN(ticketId)) {
      console.error("❌ Invalid ticket ID. Please provide a valid number.");
      process.exit(1);
    }

    console.log(`🎫 Syncing single ticket: ${ticketId}`);
    console.log("");

    try {
      const result = await glpiPollingService.syncTicketById(ticketId);
      
      if (result.success) {
        console.log("");
        console.log("✅ Ticket synced successfully!");
        console.log(`   Ticket ID: ${result.ticket_id}`);
        console.log(`   Action: ${result.action}`);
        process.exit(0);
      } else {
        console.log("");
        console.error("❌ Failed to sync ticket:");
        console.error(`   Ticket ID: ${result.ticket_id}`);
        console.error(`   Error: ${result.error}`);
        process.exit(1);
      }
    } catch (error) {
      console.error("❌ Sync failed:", error);
      console.error("Error details:", error.message);
      if (error.stack) {
        console.error("Stack trace:", error.stack);
      }
      process.exit(1);
    }
    
    return; // Exit early for single ticket sync
  }

  // Convert legacy --since to --since-minutes if needed
  let sinceMinutes = sinceMinutesArg
    ? parseInt(sinceMinutesArg.split("=")[1])
    : null;
  
  if (sinceArg && !sinceMinutes) {
    // Convert ISO timestamp to minutes ago
    const sinceDate = new Date(sinceArg.split("=")[1]);
    const now = new Date();
    sinceMinutes = Math.floor((now - sinceDate) / (1000 * 60));
    console.log(`ℹ️  Converted --since to --since-minutes=${sinceMinutes}`);
  }

  const maxTickets = maxTicketsArg
    ? parseInt(maxTicketsArg.split("=")[1])
    : limitArg
    ? parseInt(limitArg.split("=")[1])
    : 1000;

  const batchSize = batchSizeArg
    ? parseInt(batchSizeArg.split("=")[1])
    : 100;

  console.log("🚀 Starting GLPI polling sync...");
  console.log("Options:", { sinceMinutes, maxTickets, batchSize });
  console.log("");

  try {
    // Get sync status first
    const status = await glpiPollingService.getSyncStatus();
    console.log("📊 Current sync status:", status);
    console.log("");

    // Run the sync
    const results = await glpiPollingService.syncTicketsFromGLPI({
      sinceMinutes,
      maxTickets,
      batchSize,
    });

    console.log("");
    console.log("📊 Sync Results:");
    console.log("   Total tickets fetched:", results.total);
    console.log("   Successfully synced:", results.synced.length);
    console.log("   Failed:", results.failed.length);
    console.log("   Duration:", results.duration);

    if (results.summary) {
      console.log("   Success rate:", results.summary.success_rate);
    }

    if (results.failed.length > 0) {
      console.log("");
      console.log("⚠️  Failed tickets:");
      results.failed.slice(0, 10).forEach((failure) => {
        console.log(`   - Ticket ${failure.ticket_id}: ${failure.error}`);
      });
      if (results.failed.length > 10) {
        console.log(`   ... and ${results.failed.length - 10} more`);
      }
    }

    console.log("");
    console.log("✨ Sync process completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("❌ Sync failed:", error);
    console.error("Error details:", error.message);
    if (error.stack) {
      console.error("Stack trace:", error.stack);
    }
    process.exit(1);
  }
}

main();


