-- Create ticket_resolutions table
-- Stores mandatory resolution information when tickets are closed/solved
-- This ensures all resolved tickets have detailed resolution steps documented

CREATE TABLE IF NOT EXISTS ticket_resolutions (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL,
  resolved_by VARCHAR(255) NOT NULL, -- user_id of the person who resolved it
  resolution_steps TEXT NOT NULL, -- Detailed steps taken to resolve
  root_cause TEXT NOT NULL, -- What caused the issue
  prevention_measures TEXT, -- How to prevent recurrence (optional)
  time_taken_minutes INTEGER, -- Time taken to resolve (in minutes)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add foreign key constraints (if tables exist)
DO $$
BEGIN
  -- Foreign key to ticket_details
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ticket_details') THEN
    ALTER TABLE ticket_resolutions
    ADD CONSTRAINT fk_ticket_resolutions_ticket_id 
    FOREIGN KEY (ticket_id) 
    REFERENCES ticket_details(id) 
    ON DELETE CASCADE;
  END IF;
  
  -- Foreign key to users (resolved_by)
  -- Note: Using RESTRICT to prevent deletion of users who have resolved tickets
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
    ALTER TABLE ticket_resolutions
    ADD CONSTRAINT fk_ticket_resolutions_resolved_by 
    FOREIGN KEY (resolved_by) 
    REFERENCES users(user_id) 
    ON DELETE RESTRICT;
  END IF;
END $$;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_ticket_resolutions_ticket_id 
ON ticket_resolutions(ticket_id);

CREATE INDEX IF NOT EXISTS idx_ticket_resolutions_resolved_by 
ON ticket_resolutions(resolved_by);

CREATE INDEX IF NOT EXISTS idx_ticket_resolutions_created_at 
ON ticket_resolutions(created_at DESC);

-- Add unique constraint: one resolution per ticket
-- (A ticket can only have one resolution record)
CREATE UNIQUE INDEX IF NOT EXISTS idx_ticket_resolutions_unique_ticket 
ON ticket_resolutions(ticket_id);

-- Add comments
COMMENT ON TABLE ticket_resolutions IS 'Stores mandatory resolution information for closed/solved tickets';
COMMENT ON COLUMN ticket_resolutions.resolution_steps IS 'Detailed steps taken to resolve the issue (REQUIRED)';
COMMENT ON COLUMN ticket_resolutions.root_cause IS 'Root cause of the issue (REQUIRED)';
COMMENT ON COLUMN ticket_resolutions.prevention_measures IS 'Measures to prevent recurrence (OPTIONAL)';
COMMENT ON COLUMN ticket_resolutions.time_taken_minutes IS 'Time taken to resolve in minutes';

