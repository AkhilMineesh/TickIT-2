/**
 * GLPI Ticket Sync Script
 *
 * This script can be run manually or via cron to sync tickets from GLPI to Supabase.
 *
 * Usage:
 *   node src/scripts/sync-glpi-tickets.js
 *   node src/scripts/sync-glpi-tickets.js --ticket-id 12345
 *   node src/scripts/sync-glpi-tickets.js --since "2024-01-01T00:00:00Z"
 *   node src/scripts/sync-glpi-tickets.js --limit 50
 */

import "dotenv/config";
import { glpiSyncService } from "../services/glpi-sync.service.js";

async function main() {
  const args = process.argv.slice(2);

  // Parse arguments
  const ticketIdArg = args.find((arg) => arg.startsWith("--ticket-id="));
  const sinceArg = args.find((arg) => arg.startsWith("--since="));
  const limitArg = args.find((arg) => arg.startsWith("--limit="));

  const ticketId = ticketIdArg ? parseInt(ticketIdArg.split("=")[1]) : null;
  const since = sinceArg ? sinceArg.split("=")[1] : null;
  const limit = limitArg ? parseInt(limitArg.split("=")[1]) : 100;

  console.log("🚀 Starting GLPI ticket sync...");
  console.log("Options:", { ticketId, since, limit });

  try {
    if (ticketId) {
      // Sync specific ticket
      console.log(`📋 Syncing ticket ${ticketId}...`);
      const result = await glpiSyncService.syncTicket(ticketId);
      console.log("✅ Sync completed:", result);
    } else if (since) {
      // Sync tickets updated since timestamp
      console.log(`📋 Syncing tickets updated since ${since}...`);
      const results = await glpiSyncService.syncTickets([], { since, limit });
      console.log("✅ Sync completed:");
      console.log(`   - Synced: ${results.synced.length}`);
      console.log(`   - Failed: ${results.failed.length}`);
      if (results.failed.length > 0) {
        console.log("   - Errors:", results.failed);
      }
    } else {
      // Sync recent tickets (last hour)
      console.log("📋 Syncing tickets updated in the last hour...");
      const results = await glpiSyncService.syncUpdatedTickets(60);
      console.log("✅ Sync completed:");
      console.log(`   - Synced: ${results.synced.length}`);
      console.log(`   - Failed: ${results.failed.length}`);
      if (results.failed.length > 0) {
        console.log("   - Errors:", results.failed);
      }
    }

    console.log("✨ Sync process completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("❌ Sync failed:", error);
    process.exit(1);
  }
}

main();


