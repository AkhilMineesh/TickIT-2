/**
 * Test GLPI Polling Service
 * 
 * This script tests the GLPI polling service to verify it's working correctly.
 * 
 * Usage:
 *   node src/scripts/test-glpi-polling.js
 *   node src/scripts/test-glpi-polling.js --since-minutes 60
 *   node src/scripts/test-glpi-polling.js --max-tickets 50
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

  // Parse arguments - handle both --flag=value and --flag value formats
  let sinceMinutes = null;
  let maxTickets = 100;
  let batchSize = 50;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (arg.startsWith("--since-minutes=")) {
      sinceMinutes = parseInt(arg.split("=")[1]);
    } else if (arg === "--since-minutes" && args[i + 1]) {
      sinceMinutes = parseInt(args[i + 1]);
      i++; // Skip next arg
    } else if (arg.startsWith("--max-tickets=")) {
      maxTickets = parseInt(arg.split("=")[1]);
    } else if (arg === "--max-tickets" && args[i + 1]) {
      maxTickets = parseInt(args[i + 1]);
      i++; // Skip next arg
    } else if (arg.startsWith("--batch-size=")) {
      batchSize = parseInt(arg.split("=")[1]);
    } else if (arg === "--batch-size" && args[i + 1]) {
      batchSize = parseInt(args[i + 1]);
      i++; // Skip next arg
    }
  }

  console.log("🧪 Testing GLPI Polling Service...");
  console.log("Options:", { sinceMinutes, maxTickets, batchSize });
  console.log("");

  try {
    // Test 1: Get sync status
    console.log("📊 Test 1: Getting sync status...");
    const status = await glpiPollingService.getSyncStatus();
    console.log("✅ Sync status:", status);
    console.log("");

    // Test 2: Get last sync time
    console.log("📅 Test 2: Getting last sync time...");
    const lastSync = await glpiPollingService.getLastSyncTime();
    console.log("✅ Last sync time:", lastSync.toISOString());
    console.log("");

    // Test 3: Run sync (limited for testing)
    console.log("🔄 Test 3: Running sync (limited)...");
    console.log("   This will fetch and sync tickets from GLPI");
    console.log("");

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
    console.log("");

    if (results.summary) {
      console.log("📈 Summary:");
      console.log("   Success rate:", results.summary.success_rate);
      console.log("");
    }

    if (results.failed.length > 0) {
      console.log("⚠️  Failed tickets (first 5):");
      results.failed.slice(0, 5).forEach((failure) => {
        console.log(`   - Ticket ${failure.ticket_id}: ${failure.error}`);
      });
      console.log("");
    }

    if (results.synced.length > 0) {
      console.log("✅ Successfully synced tickets (first 5):");
      results.synced.slice(0, 5).forEach((success) => {
        console.log(`   - Ticket ${success.ticket_id} (${success.action})`);
      });
      console.log("");
    }

    console.log("✨ Test completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Test failed:", error);
    console.error("Error details:", {
      message: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
}

main();

