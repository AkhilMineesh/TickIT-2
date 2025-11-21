-- Create escalation_history table
-- Tracks all ticket reassignments, escalations, and transfers
-- Useful for analytics, workload distribution, and identifying training needs

CREATE TABLE IF NOT EXISTS escalation_history (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL,
  from_user_id VARCHAR(255), -- User who escalated/reassigned (NULL if system-assigned)
  to_user_id VARCHAR(255), -- User ticket was reassigned to (NULL if escalated to team)
  to_team_id INTEGER, -- Team ticket was transferred to (NULL if reassigned to user)
  escalation_type TEXT NOT NULL, -- 'reassign', 'escalate_to_head', 'transfer_team', 'system_assign'
  reason TEXT, -- Reason for escalation/reassignment
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add foreign key constraints (if tables exist)
DO $$
BEGIN
  -- Foreign key to ticket_details
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ticket_details') THEN
    ALTER TABLE escalation_history
    ADD CONSTRAINT fk_escalation_history_ticket_id 
    FOREIGN KEY (ticket_id) 
    REFERENCES ticket_details(id) 
    ON DELETE CASCADE;
  END IF;
  
  -- Foreign key to users (from_user_id)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
    ALTER TABLE escalation_history
    ADD CONSTRAINT fk_escalation_history_from_user 
    FOREIGN KEY (from_user_id) 
    REFERENCES users(user_id) 
    ON DELETE SET NULL;
    
    -- Foreign key to users (to_user_id)
    ALTER TABLE escalation_history
    ADD CONSTRAINT fk_escalation_history_to_user 
    FOREIGN KEY (to_user_id) 
    REFERENCES users(user_id) 
    ON DELETE SET NULL;
  END IF;
END $$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_escalation_history_ticket_id 
ON escalation_history(ticket_id);

CREATE INDEX IF NOT EXISTS idx_escalation_history_from_user 
ON escalation_history(from_user_id) 
WHERE from_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_escalation_history_to_user 
ON escalation_history(to_user_id) 
WHERE to_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_escalation_history_to_team 
ON escalation_history(to_team_id) 
WHERE to_team_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_escalation_history_type 
ON escalation_history(escalation_type);

CREATE INDEX IF NOT EXISTS idx_escalation_history_created_at 
ON escalation_history(created_at DESC);

-- Add check constraint for escalation_type
ALTER TABLE escalation_history
ADD CONSTRAINT chk_escalation_type 
CHECK (escalation_type IN ('reassign', 'escalate_to_head', 'transfer_team', 'system_assign'));

-- Add comments
COMMENT ON TABLE escalation_history IS 'Tracks all ticket reassignments, escalations, and transfers for analytics';
COMMENT ON COLUMN escalation_history.escalation_type IS 'Type: reassign (to another member), escalate_to_head (to team head), transfer_team (to different team), system_assign (AI assignment)';
COMMENT ON COLUMN escalation_history.reason IS 'Reason provided for the escalation/reassignment';
COMMENT ON COLUMN escalation_history.to_user_id IS 'User ID if reassigned to specific member (NULL if escalated to team)';
COMMENT ON COLUMN escalation_history.to_team_id IS 'Team ID if transferred to different team (NULL if reassigned to user)';

