/**
 * Run Supabase Migration Script
 * 
 * This script executes the sync_config table migration.
 * 
 * Usage:
 *   node src/scripts/run-migration.js
 */

import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables from .env.local (or .env)
// dotenv.config() loads .env by default, but we want .env.local
const envPath = join(process.cwd(), ".env.local");
dotenv.config({ path: envPath });
// Also try .env as fallback
if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  dotenv.config(); // Loads .env
}

// Validate environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Missing required environment variables!");
  console.error("");
  console.error("Required variables:");
  console.error("  - NEXT_PUBLIC_SUPABASE_URL");
  console.error("  - SUPABASE_SERVICE_ROLE_KEY");
  console.error("");
  console.error("Please create a .env.local file with these variables, or");
  console.error("set them in your environment before running this script.");
  console.error("");
  console.error("Example .env.local:");
  console.error("  NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co");
  console.error("  SUPABASE_SERVICE_ROLE_KEY=your-service-role-key");
  process.exit(1);
}

// Create Supabase client with service role
const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
  try {
    console.log("🚀 Checking sync_config table migration status...");
    console.log("");

    // Check if table already exists
    const { data: existingData, error: checkError } = await supabase
      .from("sync_config")
      .select("key")
      .limit(1);

    if (!checkError) {
      console.log("✅ sync_config table already exists!");
      console.log("✅ Migration not needed");
      
      // Verify it has the expected structure
      const { data: configData } = await supabase
        .from("sync_config")
        .select("*")
        .eq("key", "glpi_last_sync")
        .maybeSingle();

      if (configData) {
        console.log("✅ Initial sync config entry found");
        console.log(`   Last sync: ${configData.value}`);
      } else {
        console.log("ℹ️  Creating initial sync config entry...");
        const { error: insertError } = await supabase
          .from("sync_config")
          .upsert(
            {
              key: "glpi_last_sync",
              value: new Date().toISOString(),
              description: "Last successful GLPI sync timestamp",
            },
            { onConflict: "key" }
          );

        if (!insertError) {
          console.log("✅ Initial sync config entry created");
        }
      }

      console.log("\n✨ Migration check completed!");
      return;
    }

    // Table doesn't exist - need to create it
    // Check for various error codes that indicate table doesn't exist
    const tableNotFoundErrors = ["42P01", "PGRST116", "Could not find the table"];
    const isTableNotFound = 
      tableNotFoundErrors.some(code => 
        checkError.code === code || 
        checkError.message?.includes(code)
      );

    if (isTableNotFound) {
      console.log("⚠️  sync_config table does not exist");
      console.log("");
      console.log("📝 To create the table, please:");
      console.log("   1. Open your Supabase Dashboard");
      console.log("   2. Navigate to SQL Editor");
      console.log("   3. Copy and paste the SQL below:");
      console.log("");
      
      const migrationPath = join(__dirname, "../migrations/create_sync_config_table.sql");
      const sql = readFileSync(migrationPath, "utf-8");
      
      console.log("   " + "=".repeat(70));
      console.log(sql);
      console.log("   " + "=".repeat(70));
      console.log("");
      console.log("   4. Click 'Run' to execute the migration");
      console.log("");
      console.log("   5. Run this script again to verify: npm run migrate:sync-config");
      console.log("");
      
      process.exit(0);
    }

    throw checkError;
  } catch (error) {
    console.error("❌ Migration check failed:", error.message);
    console.error("");
    console.error("📝 Manual migration steps:");
    console.error("   1. Open Supabase Dashboard");
    console.error("   2. Go to SQL Editor");
    console.error("   3. Run the SQL from: src/migrations/create_sync_config_table.sql");
    process.exit(1);
  }
}

// Run migration
runMigration();

