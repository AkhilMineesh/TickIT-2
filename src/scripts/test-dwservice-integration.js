/**
 * DWService Integration Test Script
 *
 * This script tests if the DWService integration is properly set up.
 *
 * Usage: node src/scripts/test-dwservice-integration.js
 */

import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = resolve(__dirname, "../../.env.local");

dotenv.config({ path: envPath });

// Import Supabase client
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function testIntegration() {
  console.log("🧪 Testing DWService Integration Setup\n");
  console.log("=".repeat(60));

  // Test 1: Environment Variables
  console.log("\n📋 Test 1: Environment Variables");
  console.log("-".repeat(60));
  const dwServiceEnabled = process.env.DWSERVICE_ENABLED === "true";
  const serverUrl =
    process.env.DWSERVICE_SERVER_URL || "https://www.dwservice.net";

  console.log(
    `DWSERVICE_ENABLED: ${
      dwServiceEnabled ? "✅ true" : "❌ false (set to 'true' in .env.local)"
    }`
  );
  console.log(`DWSERVICE_SERVER_URL: ${serverUrl}`);

  if (!dwServiceEnabled) {
    console.log("\n⚠️  Warning: DWSERVICE_ENABLED is not set to 'true'");
    console.log("   Add DWSERVICE_ENABLED=true to your .env.local file\n");
  }

  // Test 2: Supabase Connection
  console.log("\n📋 Test 2: Supabase Connection");
  console.log("-".repeat(60));
  if (!supabaseUrl || !supabaseKey) {
    console.log("❌ Supabase credentials not found");
    console.log(
      "   Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local"
    );
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  console.log("✅ Supabase client created");

  // Test 3: Database Tables
  console.log("\n📋 Test 3: Database Tables");
  console.log("-".repeat(60));

  try {
    // Check if dwservice_agents table exists
    const { data: agentsTable, error: agentsError } = await supabase
      .from("dwservice_agents")
      .select("id")
      .limit(1);

    if (agentsError) {
      if (agentsError.code === "42P01") {
        console.log("❌ dwservice_agents table does not exist");
        console.log(
          "   Run migration: supabase-migrations/025_create_dwservice_agents.sql"
        );
      } else {
        console.log(`❌ Error checking table: ${agentsError.message}`);
      }
    } else {
      console.log("✅ dwservice_agents table exists");
    }

    // Check if dwservice_connection_logs table exists
    const { data: logsTable, error: logsError } = await supabase
      .from("dwservice_connection_logs")
      .select("id")
      .limit(1);

    if (logsError) {
      if (logsError.code === "42P01") {
        console.log("❌ dwservice_connection_logs table does not exist");
        console.log(
          "   Run migration: supabase-migrations/025_create_dwservice_agents.sql"
        );
      } else {
        console.log(`❌ Error checking table: ${logsError.message}`);
      }
    } else {
      console.log("✅ dwservice_connection_logs table exists");
    }
  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
  }

  // Test 4: Service Functions
  console.log("\n📋 Test 4: Service Functions");
  console.log("-".repeat(60));

  try {
    const {
      canInitiateRemoteSupport,
      getInstallationInstructions,
      getDWServiceDashboardUrl,
    } = await import("../services/dwservice.service.js");

    // Test canInitiateRemoteSupport
    const testTicket = { status: "assigned" };
    const testUser = { role: "support_employee" };
    const canInitiate = canInitiateRemoteSupport(testTicket, testUser);
    console.log(
      `canInitiateRemoteSupport: ${
        canInitiate ? "✅ Working" : "❌ Not working"
      }`
    );

    // Test getInstallationInstructions
    const instructions = getInstallationInstructions();
    console.log(
      `getInstallationInstructions: ${
        instructions ? "✅ Working" : "❌ Not working"
      }`
    );

    // Test getDWServiceDashboardUrl
    const dashboardUrl = getDWServiceDashboardUrl();
    console.log(
      `getDWServiceDashboardUrl: ${
        dashboardUrl ? "✅ Working" : "❌ Not working"
      }`
    );
    console.log(`   URL: ${dashboardUrl}`);
  } catch (error) {
    console.log(`❌ Error importing service: ${error.message}`);
  }

  // Test 5: Sample Data Check
  console.log("\n📋 Test 5: Sample Data");
  console.log("-".repeat(60));

  try {
    const { data: agents, error } = await supabase
      .from("dwservice_agents")
      .select("id, installation_code, ticket_id, device_status")
      .limit(5);

    if (error) {
      console.log(`❌ Error fetching agents: ${error.message}`);
    } else {
      console.log(`✅ Found ${agents?.length || 0} agent(s) in database`);
      if (agents && agents.length > 0) {
        console.log("\n   Sample agents:");
        agents.forEach((agent, idx) => {
          console.log(
            `   ${idx + 1}. Code: ${agent.installation_code}, Ticket: ${
              agent.ticket_id
            }, Status: ${agent.device_status}`
          );
        });
      }
    }
  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
  }

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("📊 Test Summary");
  console.log("=".repeat(60));
  console.log("\n✅ Basic setup tests completed");
  console.log("\n📝 Next Steps:");
  console.log("   1. If tables don't exist, run the migration");
  console.log("   2. Create an agent in DWService dashboard");
  console.log("   3. Test in UI: Open ticket -> Click Remote Support");
  console.log("   4. Enter installation code and assign to ticket");
  console.log("   5. Check database to verify entry was created");
  console.log("   6. Check ticket conversations for log entry\n");
}

// Run tests
testIntegration().catch((error) => {
  console.error("❌ Test script failed:", error);
  process.exit(1);
});
