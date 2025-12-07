-- Fix CSAT surveys table: Make rating nullable
-- This migration fixes the issue where rating was set as NOT NULL
-- but surveys are created before users respond

-- Alter the rating column to allow NULL values
ALTER TABLE csat_surveys 
  ALTER COLUMN rating DROP NOT NULL;

-- Update the check constraint to allow NULL (PostgreSQL allows NULL in CHECK constraints by default)
-- The existing CHECK constraint already allows NULL, so no change needed there

