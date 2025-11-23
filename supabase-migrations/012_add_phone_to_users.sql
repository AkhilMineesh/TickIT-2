-- Add phone number column to users table for SMS notifications
-- Run this migration in your Supabase SQL editor

-- Add phone_number column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'phone_number'
  ) THEN
    ALTER TABLE users ADD COLUMN phone_number VARCHAR(20);
    COMMENT ON COLUMN users.phone_number IS 'Phone number for SMS notifications (10 digits, without country code)';
  END IF;
END $$;

-- Add index for phone number lookups
CREATE INDEX IF NOT EXISTS idx_users_phone_number ON users(phone_number) WHERE phone_number IS NOT NULL;

-- Add constraint to ensure phone numbers are 10 digits (optional, can be removed if international numbers needed)
-- ALTER TABLE users ADD CONSTRAINT check_phone_format CHECK (phone_number IS NULL OR phone_number ~ '^[0-9]{10}$');

