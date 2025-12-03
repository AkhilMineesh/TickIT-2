/**
 * Test Script for DWService Remote Support Integration
 *
 * This script tests the remote support link generation and validation.
 *
 * Usage: node src/scripts/test-remote-support.js
 */

import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = resolve(__dirname, "../../.env.local");

dotenv.config({ path: envPath });

// Import the service
import {
  generateRemoteSupportLink,
  canInitiateRemoteSupport,
  validateRemoteSession,
  logRemoteSession,
} from "../services/dwservice.service.js";

// Test data
const testTicket = {
  id: "TEST-12345",
  status: "assigned",
  requester_email: "test@example.com",
  requester_name: "Test User",
  _is_solman: false,
};

const testUser = {
  id: "user-123",
  role: "support_employee",
  email: "support@example.com",
};

async function testRemoteSupport() {
  console.log("🧪 Testing DWService Remote Support Integration\n");
  console.log("=".repeat(60));

  // Test 1: Check if remote support is enabled
  console.log("\n📋 Test 1: Environment Configuration");
  console.log("-".repeat(60));
  const dwServiceEnabled = process.env.DWSERVICE_ENABLED === "true";
  const serverUrl =
    process.env.DWSERVICE_SERVER_URL || "https://www.dwservice.net";

  console.log(
    `DWSERVICE_ENABLED: ${dwServiceEnabled ? "✅ true" : "❌ false"}`
  );
  console.log(`DWSERVICE_SERVER_URL: ${serverUrl}`);

  if (!dwServiceEnabled) {
    console.log('\n⚠️  Warning: DWSERVICE_ENABLED is not set to "true"');
    console.log("   Add DWSERVICE_ENABLED=true to your .env.local file\n");
  }

  // Test 2: Check permission function
  console.log("\n📋 Test 2: Permission Check");
  console.log("-".repeat(60));
  const canInitiate = canInitiateRemoteSupport(testTicket, testUser);
  console.log(
    `Can initiate remote support: ${canInitiate ? "✅ Yes" : "❌ No"}`
  );

  if (!canInitiate) {
    console.log(
      "   This might be expected if ticket is resolved or user lacks permissions"
    );
  }

  // Test 3: Generate remote support link
  console.log("\n📋 Test 3: Link Generation");
  console.log("-".repeat(60));
  try {
    const result = await generateRemoteSupportLink(
      testTicket.id,
      testTicket.requester_email,
      testTicket.requester_name
    );

    if (result.success) {
      console.log("✅ Link generated successfully");
      console.log(`   Session ID: ${result.sessionId}`);
      console.log(`   Link: ${result.link}`);
      console.log(`   Expires At: ${result.expiresAt}`);

      // Test 4: Validate session
      console.log("\n📋 Test 4: Session Validation");
      console.log("-".repeat(60));
      const validation = await validateRemoteSession(result.sessionId);
      console.log(`Session valid: ${validation.valid ? "✅ Yes" : "❌ No"}`);

      if (validation.error) {
        console.log(`   Error: ${validation.error}`);
      }

      // Test 5: Log session (simulated)
      console.log("\n📋 Test 5: Session Logging");
      console.log("-".repeat(60));
      console.log(
        "   Note: This would log to ticket_conversations in production"
      );
      console.log("   Session logging requires database connection");
    } else {
      console.log("❌ Link generation failed");
      console.log(`   Error: ${result.error}`);
    }
  } catch (error) {
    console.log("❌ Error during link generation");
    console.log(`   ${error.message}`);
  }

  // Test 6: Test with different user roles
  console.log("\n📋 Test 6: Role-Based Access");
  console.log("-".repeat(60));
  const roles = [
    { role: "support_employee", expected: true },
    { role: "admin", expected: true },
    { role: "super_admin", expected: true },
    { role: "employee", expected: false },
    { role: "user", expected: false },
  ];

  roles.forEach(({ role, expected }) => {
    const testUserWithRole = { ...testUser, role };
    const canAccess = canInitiateRemoteSupport(testTicket, testUserWithRole);
    const status = canAccess === expected ? "✅" : "❌";
    console.log(
      `   ${role}: ${canAccess ? "Can access" : "Cannot access"} ${status}`
    );
  });

  // Test 7: Test with resolved ticket
  console.log("\n📋 Test 7: Resolved Ticket Check");
  console.log("-".repeat(60));
  const resolvedTicket = { ...testTicket, status: "resolved" };
  const canAccessResolved = canInitiateRemoteSupport(resolvedTicket, testUser);
  console.log(
    `Can access resolved ticket: ${
      canAccessResolved ? "❌ Yes (should be No)" : "✅ No (correct)"
    }`
  );

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("📊 Test Summary");
  console.log("=".repeat(60));
  console.log("\n✅ All basic tests completed");
  console.log("\n📝 Next Steps:");
  console.log("   1. Verify environment variables are set correctly");
  console.log(
    '   2. Test the UI by clicking "Remote Support" button in a ticket'
  );
  console.log("   3. Generate a real link and test with DWService");
  console.log("   4. Verify session is logged in ticket conversations\n");
}

// Run tests
testRemoteSupport().catch((error) => {
  console.error("❌ Test script failed:", error);
  process.exit(1);
});
