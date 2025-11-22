-- Add user assignment column to ticket_details table
-- This allows tickets to be assigned to individual support team members

ALTER TABLE ticket_details
ADD COLUMN IF NOT EXISTS _users_id_assign INTEGER;

-- Add index for faster queries on assigned tickets
CREATE INDEX IF NOT EXISTS idx_ticket_details_assigned_user 
ON ticket_details(_users_id_assign) 
WHERE _users_id_assign IS NOT NULL;

-- Add comment
COMMENT ON COLUMN ticket_details._users_id_assign IS 'User ID of the support team member assigned to this ticket';



