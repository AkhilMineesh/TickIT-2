/**
 * Check GLPI Field IDs Script
 * 
 * This script helps verify GLPI field IDs by fetching a sample ticket
 * and displaying its structure. Use this to adjust field mappings if needed.
 * 
 * Usage:
 *   node src/scripts/check-glpi-fields.js
 *   node src/scripts/check-glpi-fields.js --ticket-id 12345
 */

import dotenv from "dotenv";
import { join } from "path";

// Load environment variables FIRST, before importing any modules that need them
const envPath = join(process.cwd(), ".env.local");
dotenv.config({ path: envPath });
if (!process.env.GLPI_BASE_URL) {
  dotenv.config(); // Loads .env
}

// Now import GLPI client that depends on environment variables
import { glpi } from "../lib/glpi.js";

// Validate environment variables
if (!process.env.GLPI_BASE_URL || !process.env.GLPI_APP_TOKEN || !process.env.GLPI_USER_TOKEN) {
  console.error("❌ Missing GLPI environment variables!");
  console.error("Required: GLPI_BASE_URL, GLPI_APP_TOKEN, GLPI_USER_TOKEN");
  process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);
  const ticketIdArg = args.find((arg) => arg.startsWith("--ticket-id="));
  const ticketId = ticketIdArg
    ? parseInt(ticketIdArg.split("=")[1])
    : null;

  try {
    console.log("🔍 Checking GLPI field structure...");
    console.log("");

    // Initialize GLPI session
    console.log("🔐 Initializing GLPI session...");
    await glpi.initSession();
    console.log("✅ GLPI session initialized");
    console.log("");

    if (ticketId) {
      // Get specific ticket
      console.log(`📋 Fetching ticket ${ticketId}...`);
      const ticket = await glpi.getTicket(ticketId);
      console.log("✅ Ticket fetched");
      console.log("");
      displayTicketStructure(ticket, `Ticket ${ticketId}`);
    } else {
      // Search for recent tickets
      console.log("📋 Searching for recent tickets...");
      const searchParams = {
        range: "0-4", // Get first 5 tickets
        sort: 19, // Sort by date_mod
        order: "DESC",
      };

      const response = await glpi.searchTickets(searchParams);
      console.log("✅ Search completed");
      console.log("");

      // Handle different response formats
      let tickets = [];
      if (Array.isArray(response)) {
        tickets = response;
      } else if (response[0] && Array.isArray(response[0])) {
        tickets = response[0];
      } else if (response.data && Array.isArray(response.data)) {
        tickets = response.data;
      }

      if (tickets.length === 0) {
        console.log("⚠️  No tickets found. Try specifying a ticket ID:");
        console.log("   node src/scripts/check-glpi-fields.js --ticket-id 12345");
        await glpi.killSession();
        process.exit(0);
      }

      console.log(`📦 Found ${tickets.length} ticket(s). Analyzing structure...`);
      console.log("");

      // Display structure of first ticket
      const firstTicket = Array.isArray(tickets[0]) ? tickets[0] : tickets[0];
      displayTicketStructure(firstTicket, "Sample Ticket");
    }

    // Cleanup
    await glpi.killSession();
    console.log("");
    console.log("✨ Analysis completed!");
    console.log("");
    console.log("💡 Tips:");
    console.log("   - Check the field names in the ticket structure above");
    console.log("   - Compare with normalizeGLPITicket() in glpi-polling.service.js");
    console.log("   - Adjust field mappings if your GLPI version uses different names");
    console.log("   - Verify date_mod field ID (usually 19) matches your GLPI version");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.stack) {
      console.error("Stack:", error.stack);
    }
    try {
      await glpi.killSession();
    } catch (e) {
      // Ignore cleanup errors
    }
    process.exit(1);
  }
}

function displayTicketStructure(ticket, title) {
  console.log(`📊 ${title} Structure:`);
  console.log("=" .repeat(80));
  console.log("");

  // Display all fields
  const fields = Object.keys(ticket);
  console.log(`Found ${fields.length} fields:`);
  console.log("");

  // Group fields by category
  const categories = {
    "ID & Basic Info": ["id", "name", "title", "content", "description"],
    "Dates": [
      "date",
      "date_creation",
      "date_mod",
      "solvedate",
      "closedate",
      "time_to_resolve",
    ],
    "Status & Type": [
      "status",
      "status_id",
      "type",
      "type_id",
      "requesttypes_id",
      "requesttype_id",
    ],
    "Priority & Impact": [
      "priority",
      "priority_id",
      "urgency",
      "urgency_id",
      "impact",
      "impact_id",
    ],
    "Users": [
      "_users_id_requester",
      "_users_requester_id",
      "users_id_recipient",
      "_users_id_assign",
      "_users_id_observer",
    ],
    "Groups": ["_groups_id_assign", "_groups_assign_id", "_groups_id_observer"],
    "Categories": [
      "itilcategories_id",
      "itilcategory_id",
      "itilcategory",
    ],
    "Other": [],
  };

  // Categorize fields
  const categorized = {};
  Object.keys(categories).forEach((cat) => {
    categorized[cat] = [];
  });

  fields.forEach((field) => {
    let categorized_field = false;
    Object.entries(categories).forEach(([cat, catFields]) => {
      if (catFields.includes(field)) {
        categorized[cat].push(field);
        categorized_field = true;
      }
    });
    if (!categorized_field) {
      categorized["Other"].push(field);
    }
  });

  // Display categorized fields
  Object.entries(categorized).forEach(([category, catFields]) => {
    if (catFields.length > 0) {
      console.log(`\n${category}:`);
      catFields.forEach((field) => {
        const value = ticket[field];
        const valueStr =
          typeof value === "object"
            ? JSON.stringify(value).substring(0, 50)
            : String(value).substring(0, 50);
        console.log(`   ${field.padEnd(30)} = ${valueStr}`);
      });
    }
  });

  console.log("");
  console.log("=" .repeat(80));
  console.log("");

  // Show raw JSON (formatted)
  console.log("📄 Raw Ticket Data (first 1000 chars):");
  console.log(JSON.stringify(ticket, null, 2).substring(0, 1000));
  if (JSON.stringify(ticket, null, 2).length > 1000) {
    console.log("... (truncated)");
  }
  console.log("");
}

main();

