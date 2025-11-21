/**
 * Debug Sync Script
 * 
 * Helps debug why tickets aren't being found during sync.
 * 
 * Usage:
 *   node src/scripts/debug-sync.js
 */

import dotenv from "dotenv";
import { join } from "path";
import { glpiPollingService } from "../services/glpi-polling.service.js";
import { glpi } from "../lib/glpi.js";

// Load environment variables
const envPath = join(process.cwd(), ".env.local");
dotenv.config({ path: envPath });
if (!process.env.GLPI_BASE_URL) {
  dotenv.config();
}

async function debugSync() {
  try {
    console.log("🔍 Debugging GLPI Sync");
    console.log("=" .repeat(60));
    console.log("");

    // 1. Check last sync time
    console.log("1️⃣  Checking last sync time...");
    const lastSync = await glpiPollingService.getLastSyncTime();
    console.log(`   Last sync: ${lastSync.toISOString()}`);
    console.log(`   Unix timestamp: ${Math.floor(lastSync.getTime() / 1000)}`);
    console.log(`   Local time: ${lastSync.toLocaleString()}`);
    console.log("");

    // 2. Test GLPI search with different criteria
    console.log("2️⃣  Testing GLPI search...");
    await glpi.initSession();
    
    // Search without date filter (get recent tickets)
    console.log("   Searching for recent tickets (no date filter)...");
    const recentTickets = await glpi.searchTickets({
      range: "0-9",
      sort: 19, // date_mod
      order: "DESC",
    });

    if (recentTickets && recentTickets.data) {
      console.log(`   Found ${recentTickets.data.length} recent tickets`);
      console.log("   Recent tickets:");
      recentTickets.data.slice(0, 5).forEach((ticket, idx) => {
        const ticketId = ticket['2'] || ticket.id;
        const ticketName = ticket['1'] || ticket.name || 'Unknown';
        const dateMod = ticket['19'] || ticket.date_mod || 'Unknown';
        console.log(`     ${idx + 1}. Ticket ${ticketId}: "${ticketName}" (modified: ${dateMod})`);
      });
    } else {
      console.log("   ⚠️  No tickets found or unexpected response format");
      console.log("   Response:", JSON.stringify(recentTickets, null, 2).substring(0, 500));
    }
    console.log("");

    // 3. Test search with date filter
    console.log("3️⃣  Testing search with date filter...");
    const unixTimestamp = Math.floor(lastSync.getTime() / 1000);
    console.log(`   Searching for tickets modified after: ${lastSync.toISOString()}`);
    console.log(`   Unix timestamp: ${unixTimestamp}`);
    
    const filteredTickets = await glpi.searchTickets({
      criteria: JSON.stringify([
        {
          field: 19, // date_mod
          searchtype: "morethan",
          value: unixTimestamp,
        },
      ]),
      range: "0-9",
      sort: 19,
      order: "DESC",
    });

    if (filteredTickets && filteredTickets.data) {
      console.log(`   Found ${filteredTickets.data.length} tickets modified after last sync`);
      if (filteredTickets.data.length === 0) {
        console.log("   ⚠️  No tickets found - this explains why sync finds nothing");
        console.log("   💡 Try:");
        console.log("      - Reset last sync time");
        console.log("      - Use longer time window: --since-minutes 1440");
        console.log("      - Check if tickets actually have date_mod > last sync");
      }
    } else {
      console.log("   ⚠️  Empty response from GLPI");
    }
    console.log("");

    // 4. Check timezone
    console.log("4️⃣  Timezone check...");
    console.log(`   System timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`);
    console.log(`   Current time (UTC): ${new Date().toISOString()}`);
    console.log(`   Current time (local): ${new Date().toLocaleString()}`);
    console.log("");

    // 5. Recommendations
    console.log("5️⃣  Recommendations:");
    console.log("   If no tickets found:");
    console.log("   1. Reset sync time: DELETE FROM sync_config WHERE key = 'glpi_last_sync';");
    console.log("   2. Use longer window: npm run sync:glpi:test -- --since-minutes 1440");
    console.log("   3. Check ticket modification dates in GLPI");
    console.log("");

    await glpi.killSession();
    console.log("✅ Debug complete");
  } catch (error) {
    console.error("❌ Debug failed:", error.message);
    console.error(error.stack);
  }
}

debugSync();

