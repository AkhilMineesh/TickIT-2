-- Migration: Create sync_config table for tracking last sync times
-- This table stores configuration values for various sync services
-- 
-- Run this migration in your Supabase SQL editor or via migration tool

CREATE TABLE IF NOT EXISTS sync_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_sync_config_key ON sync_config(key);

-- Insert initial sync config entry (optional - will be created on first sync)
-- INSERT INTO sync_config (key, value, description)
-- VALUES (
--   'glpi_last_sync',
--   NOW()::TEXT,
--   'Last successful GLPI sync timestamp'
-- )
-- ON CONFLICT (key) DO NOTHING;

-- Add comment to table
COMMENT ON TABLE sync_config IS 'Stores configuration values for sync services, including last sync timestamps';

