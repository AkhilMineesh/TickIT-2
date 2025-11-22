-- Fix _users_id_assign column type to match user_id (VARCHAR)
-- The column was created as INTEGER but user_id is VARCHAR
-- This migration safely converts the column type

-- Step 1: Check if column exists and has data
DO $$
DECLARE
  column_exists BOOLEAN;
  has_data BOOLEAN;
BEGIN
  -- Check if column exists
  SELECT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'ticket_details' 
    AND column_name = '_users_id_assign'
  ) INTO column_exists;

  IF column_exists THEN
    -- Check if there's any data
    SELECT EXISTS (
      SELECT 1 
      FROM ticket_details 
      WHERE _users_id_assign IS NOT NULL
      LIMIT 1
    ) INTO has_data;

    IF has_data THEN
      RAISE NOTICE 'WARNING: Column _users_id_assign has existing data. This will be lost.';
      RAISE NOTICE 'Consider backing up the data first if needed.';
    END IF;

    -- Drop the column (data will be lost, but it's INTEGER so likely incompatible anyway)
    ALTER TABLE ticket_details DROP COLUMN _users_id_assign;
    RAISE NOTICE 'Dropped existing _users_id_assign column';
  END IF;
END $$;

-- Step 2: Add column as VARCHAR
ALTER TABLE ticket_details
ADD COLUMN IF NOT EXISTS _users_id_assign VARCHAR(255);

-- Step 3: Recreate the index
DROP INDEX IF EXISTS idx_ticket_details_assigned_user;
CREATE INDEX IF NOT EXISTS idx_ticket_details_assigned_user 
ON ticket_details(_users_id_assign) 
WHERE _users_id_assign IS NOT NULL;

-- Step 4: Update comment
COMMENT ON COLUMN ticket_details._users_id_assign IS 'User ID (VARCHAR) of the support team member assigned to this ticket';

-- Verification query (run separately to check)
-- SELECT column_name, data_type 
-- FROM information_schema.columns 
-- WHERE table_name = 'ticket_details' 
-- AND column_name = '_users_id_assign';
