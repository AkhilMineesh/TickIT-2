-- Add assigned_user_id column to sla_alerts table
-- This allows alerts to be sent to specific team members when their assigned tickets breach

ALTER TABLE sla_alerts 
ADD COLUMN IF NOT EXISTS assigned_user_id VARCHAR(255);

-- Add foreign key constraint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
    ALTER TABLE sla_alerts
    ADD CONSTRAINT fk_sla_alerts_assigned_user 
    FOREIGN KEY (assigned_user_id) 
    REFERENCES users(user_id) 
    ON DELETE SET NULL;
  END IF;
END $$;

-- Create index for filtering alerts by assigned user
CREATE INDEX IF NOT EXISTS idx_sla_alerts_assigned_user 
ON sla_alerts(assigned_user_id, is_read) 
WHERE assigned_user_id IS NOT NULL AND is_read = false;

-- Add comment
COMMENT ON COLUMN sla_alerts.assigned_user_id IS 'User ID of the team member assigned to the ticket. NULL means alert is for admins only.';

