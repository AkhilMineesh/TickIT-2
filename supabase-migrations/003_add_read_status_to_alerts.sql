-- Add read status to sla_alerts table
ALTER TABLE sla_alerts 
ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT false;

-- Create index for unread alerts
CREATE INDEX IF NOT EXISTS idx_sla_alerts_unread ON sla_alerts(ticket_id, is_read) WHERE is_read = false;

