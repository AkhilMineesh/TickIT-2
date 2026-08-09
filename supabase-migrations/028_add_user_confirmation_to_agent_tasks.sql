p-- Migration: Add user confirmation fields to agent_tasks
-- This enables requiring user approval before executing commands on their machine
-- 
-- NOTE: If you're running migration 027 fresh, this migration is NOT needed
-- as 027 already includes these fields. This migration is only for databases
-- that were created before the confirmation fields were added to 027.

-- Check if columns already exist (they will if 027 was run with confirmation fields)
DO $$
BEGIN
  -- Add requires_user_confirmation column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'agent_tasks' 
    AND column_name = 'requires_user_confirmation'
  ) THEN
    ALTER TABLE agent_tasks
    ADD COLUMN requires_user_confirmation BOOLEAN DEFAULT true;
    
    COMMENT ON COLUMN agent_tasks.requires_user_confirmation IS 'Whether user approval is required before executing this command';
  END IF;

  -- Add user_confirmed column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'agent_tasks' 
    AND column_name = 'user_confirmed'
  ) THEN
    ALTER TABLE agent_tasks
    ADD COLUMN user_confirmed BOOLEAN DEFAULT false;
    
    COMMENT ON COLUMN agent_tasks.user_confirmed IS 'Whether the user has confirmed execution of this command';
  END IF;

  -- Update status check constraint to include 'awaiting_confirmation' if needed
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'agent_tasks_status_check'
    AND table_name = 'agent_tasks'
  ) THEN
    -- Check if constraint already includes 'awaiting_confirmation'
    -- If not, drop and recreate it
    ALTER TABLE agent_tasks
    DROP CONSTRAINT agent_tasks_status_check;
  END IF;
  
  -- Recreate constraint with all statuses including 'awaiting_confirmation'
  ALTER TABLE agent_tasks
  ADD CONSTRAINT agent_tasks_status_check 
  CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled', 'awaiting_confirmation'));
END $$;

-- Add index for filtering by confirmation status (if it doesn't exist)
CREATE INDEX IF NOT EXISTS idx_agent_tasks_requires_confirmation 
ON agent_tasks(requires_user_confirmation, user_confirmed) 
WHERE status = 'awaiting_confirmation';

