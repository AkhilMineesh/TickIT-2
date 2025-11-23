// Test Fast2SMS integration
// Usage: node src/scripts/test-fast2sms.js <phone_number> "message"
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";
import { fast2smsService } from "../services/fast2sms.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "../../.env") });

const phoneNumber = process.argv[2];
const message = process.argv[3] || "Test SMS from TickIT SLA Alert System";

async function testFast2SMS() {
  console.log("🧪 Testing Fast2SMS Integration\n");

  // Check if configured
  if (!fast2smsService.isConfigured()) {
    console.log("❌ Fast2SMS not configured!");
    console.log("   Please add FAST2SMS_API_KEY to your .env file\n");
    process.exit(1);
  }

  console.log("✅ Fast2SMS API key found\n");

  if (!phoneNumber) {
    console.log("Usage: node test-fast2sms.js <phone_number> [message]");
    console.log('Example: node test-fast2sms.js 9876543210 "Test message"\n');
    process.exit(1);
  }

  // Validate phone number
  const cleanPhone = String(phoneNumber).replace(/\D/g, "");
  if (cleanPhone.length !== 10) {
    console.log("❌ Invalid phone number!");
    console.log("   Phone number must be 10 digits (without country code)");
    console.log(`   Provided: ${phoneNumber}\n`);
    process.exit(1);
  }

  console.log(`📱 Sending test SMS to: ${cleanPhone}`);
  console.log(`📝 Message: ${message}\n`);

  try {
    const result = await fast2smsService.sendSMS(cleanPhone, message, {
      route: "q", // Quick transactional
    });

    if (result.success) {
      console.log("✅ SMS sent successfully!");
      console.log(`   Message ID: ${result.messageId || "N/A"}`);
      console.log(`   Phone: ${result.phoneNumber}`);
    } else {
      console.log("❌ Failed to send SMS");
      console.log(`   Error: ${result.error || "Unknown error"}`);
      if (result.data) {
        console.log(`   Details:`, result.data);
      }
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

testFast2SMS();
