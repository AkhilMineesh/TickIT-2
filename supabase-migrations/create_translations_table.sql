-- Create translations table for multi-language support
-- This table stores precomputed translations for all UI text

CREATE TABLE IF NOT EXISTS translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  translation TEXT NOT NULL,
  context TEXT, -- Optional: page/component context (e.g., 'landing', 'dashboard', 'tickets')
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure unique key-language combination
  UNIQUE(key, language)
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_translations_key ON translations(key);
CREATE INDEX IF NOT EXISTS idx_translations_language ON translations(language);
CREATE INDEX IF NOT EXISTS idx_translations_key_language ON translations(key, language);
CREATE INDEX IF NOT EXISTS idx_translations_context ON translations(context);

-- Add comments for documentation
COMMENT ON TABLE translations IS 'Stores precomputed translations for UI text in multiple languages';
COMMENT ON COLUMN translations.key IS 'Translation key (e.g., "dashboard.title", "tickets.create")';
COMMENT ON COLUMN translations.language IS 'Language code (e.g., "en", "hi")';
COMMENT ON COLUMN translations.translation IS 'The translated text';
COMMENT ON COLUMN translations.context IS 'Optional context for organization (e.g., page or component name)';

-- Enable Row Level Security (RLS)
ALTER TABLE translations ENABLE ROW LEVEL SECURITY;

-- Policy: Allow all authenticated users to read translations
CREATE POLICY "Anyone can read translations"
  ON translations
  FOR SELECT
  USING (true);

-- Policy: Only admins can insert/update/delete translations
-- Note: This application uses custom auth (not Supabase Auth), so auth.uid() may not work
-- Translations should be managed via API endpoints with proper authorization checks
-- For now, we'll restrict writes to service role or handle via application layer
-- Alternatively, if using Supabase Auth, uncomment and adjust the policy below

-- Option 1: Allow only service role (when using service role key)
-- This means only backend/admin operations can modify translations
-- Reads are allowed for all (see policy above)

-- Option 2: If you want to use RLS with auth.uid() (requires Supabase Auth setup):
-- CREATE POLICY "Admins can manage translations"
--   ON translations
--   FOR ALL
--   USING (
--     EXISTS (
--       SELECT 1 FROM users
--       WHERE users.user_id = auth.uid()::text
--       AND users.role IN ('admin', 'super admin', 'super_admin')
--     )
--   )
--   WITH CHECK (
--     EXISTS (
--       SELECT 1 FROM users
--       WHERE users.user_id = auth.uid()::text
--       AND users.role IN ('admin', 'super admin', 'super_admin')
--     )
--   );

-- For now, restrict writes via application layer or service role
-- Translations will be managed through API endpoints with proper auth checks

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_translations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_translations_updated_at
  BEFORE UPDATE ON translations
  FOR EACH ROW
  EXECUTE FUNCTION update_translations_updated_at();

