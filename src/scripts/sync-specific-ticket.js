/**
 * Sync Specific Ticket Script
 * 
 * Syncs a specific ticket by ID from GLPI to Supabase.
 * 
 * Usage:
 *   node src/scripts/sync-specific-ticket.js 42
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

async function syncTicket(ticketId) {
  try {
    console.log(`🔄 Syncing ticket ${ticketId} from GLPI...`);
    console.log("");

    // Initialize GLPI session
    await glpi.initSession();
    console.log("✅ GLPI session initialized");
    console.log("");

    // Fetch the ticket
    console.log(`📋 Fetching ticket ${ticketId} from GLPI...`);
    const ticket = await glpi.getTicket(ticketId);
    
    if (!ticket) {
      throw new Error(`Ticket ${ticketId} not found in GLPI`);
    }

    console.log("✅ Ticket fetched from GLPI");
    console.log(`   Name: ${ticket.name || ticket.title || 'N/A'}`);
    console.log(`   ID: ${ticket.id}`);
    if (ticket.date_mod) {
      console.log(`   Modified: ${ticket.date_mod}`);
    }
    if (ticket.date_creation) {
      console.log(`   Created: ${ticket.date_creation}`);
    }
    console.log("");

    // Sync to Supabase
    console.log("💾 Syncing to Supabase...");
    const result = await glpiPollingService.syncSingleTicket(ticket);

    if (result.success) {
      console.log("✅ Ticket synced successfully!");
      console.log(`   Ticket ID: ${result.ticket_id}`);
      console.log(`   Action: ${result.action}`);
      console.log("");
      console.log("✨ Sync complete!");
    } else {
      console.error("❌ Sync failed:");
      console.error(`   Error: ${result.error}`);
      process.exit(1);
    }

    // Cleanup
    await glpi.killSession();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error syncing ticket:", error.message);
    console.error(error.stack);
    try {
      await glpi.killSession();
    } catch (e) {
      // Ignore cleanup errors
    }
    process.exit(1);
  }
}

// Get ticket ID from command line
const ticketId = process.argv[2];

if (!ticketId) {
  console.error("❌ Please provide a ticket ID");
  console.error("");
  console.error("Usage:");
  console.error("  node src/scripts/sync-specific-ticket.js <ticket_id>");
  console.error("");
  console.error("Example:");
  console.error("  node src/scripts/sync-specific-ticket.js 42");
  process.exit(1);
}

const ticketIdNum = parseInt(ticketId, 10);
if (isNaN(ticketIdNum)) {
  console.error(`❌ Invalid ticket ID: ${ticketId}`);
  process.exit(1);
}

syncTicket(ticketIdNum);

