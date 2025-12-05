/**
 * Seed Translation Script
 * Utility script to seed or update translations in the database
 * 
 * Usage:
 *   node scripts/seed-translations.js
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: Supabase credentials not found in environment variables');
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY)');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seedTranslations() {
  console.log('🚀 Starting translation seed...\n');

  try {
    // Read the seed SQL file
    const seedFilePath = join(__dirname, '../supabase-migrations/seed_initial_translations.sql');
    const seedSQL = readFileSync(seedFilePath, 'utf8');

    // Split by semicolons and filter out comments/empty lines
    const statements = seedSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => 
        stmt && 
        !stmt.startsWith('--') && 
        !stmt.startsWith('COMMENT') &&
        stmt.length > 0
      );

    // Extract INSERT statements
    const insertStatements = statements.filter(stmt => 
      stmt.toUpperCase().startsWith('INSERT INTO TRANSLATIONS')
    );

    if (insertStatements.length === 0) {
      console.error('❌ No INSERT statements found in seed file');
      return;
    }

    console.log(`📝 Found ${insertStatements.length} translation sets\n`);

    // Parse and insert translations
    let insertedCount = 0;
    let updatedCount = 0;

    for (const statement of insertStatements) {
      // Extract VALUES clause
      const valuesMatch = statement.match(/VALUES\s+(.+?)(?:\s+ON CONFLICT|$)/is);
      if (!valuesMatch) continue;

      const valuesString = valuesMatch[1].trim();
      
      // Parse individual rows
      const rows = valuesString.match(/\([^)]+\)/g) || [];
      
      for (const row of rows) {
        // Extract values from (key, language, translation, context)
        const match = row.match(/\(['"]([^'"]+)['"],\s*['"]([^'"]+)['"],\s*['"]([^'"]+)['"](?:,\s*['"]([^'"]*)['"])?\)/);
        
        if (!match) continue;

        const [, key, language, translation, context] = match;

        try {
          // Check if translation exists
          const { data: existing } = await supabase
            .from('translations')
            .select('id')
            .eq('key', key)
            .eq('language', language)
            .single();

          if (existing) {
            // Update existing
            const { error } = await supabase
              .from('translations')
              .update({
                translation,
                context: context || null,
                updated_at: new Date().toISOString(),
              })
              .eq('key', key)
              .eq('language', language);

            if (error) throw error;
            updatedCount++;
          } else {
            // Insert new
            const { error } = await supabase
              .from('translations')
              .insert({
                key,
                language,
                translation,
                context: context || null,
              });

            if (error) throw error;
            insertedCount++;
          }
        } catch (error) {
          console.error(`❌ Error processing ${key} (${language}):`, error.message);
        }
      }
    }

    console.log(`✅ Translation seed completed!\n`);
    console.log(`   Inserted: ${insertedCount} new translations`);
    console.log(`   Updated: ${updatedCount} existing translations`);
    console.log(`   Total: ${insertedCount + updatedCount} translations processed\n`);

  } catch (error) {
    console.error('❌ Error seeding translations:', error);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedTranslations();
}

export { seedTranslations };




