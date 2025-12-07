-- Ticket Linking Schema
-- Allows tickets to be linked to parent tickets for duplicate issue tracking
-- When a parent ticket is resolved, linked tickets receive the resolution steps

-- Add linking columns to ticket_details table
ALTER TABLE ticket_details
ADD COLUMN IF NOT EXISTS parent_ticket_id BIGINT,
ADD COLUMN IF NOT EXISTS parent_ticket_type TEXT CHECK (parent_ticket_type IN ('glpi', 'solman')),
ADD COLUMN IF NOT EXISTS is_linked BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS linked_ticket_status TEXT DEFAULT 'pending_resolution' 
  CHECK (linked_ticket_status IN ('pending_resolution', 'resolution_provided', 'accepted', 'rejected', 'officially_created')),
ADD COLUMN IF NOT EXISTS provided_resolution_steps TEXT,
ADD COLUMN IF NOT EXISTS resolution_provided_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS resolution_accepted_at TIMESTAMPTZ;

-- Add linking columns to solman_tickets table
ALTER TABLE solman_tickets
ADD COLUMN IF NOT EXISTS parent_ticket_id BIGINT,
ADD COLUMN IF NOT EXISTS parent_ticket_type TEXT CHECK (parent_ticket_type IN ('glpi', 'solman')),
ADD COLUMN IF NOT EXISTS is_linked BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS linked_ticket_status TEXT DEFAULT 'pending_resolution'
  CHECK (linked_ticket_status IN ('pending_resolution', 'resolution_provided', 'accepted', 'rejected', 'officially_created')),
ADD COLUMN IF NOT EXISTS provided_resolution_steps TEXT,
ADD COLUMN IF NOT EXISTS resolution_provided_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS resolution_accepted_at TIMESTAMPTZ;

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_ticket_details_parent_ticket 
  ON ticket_details(parent_ticket_id, parent_ticket_type) 
  WHERE parent_ticket_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ticket_details_is_linked 
  ON ticket_details(is_linked) 
  WHERE is_linked = true;

CREATE INDEX IF NOT EXISTS idx_ticket_details_linked_status 
  ON ticket_details(linked_ticket_status) 
  WHERE is_linked = true;

CREATE INDEX IF NOT EXISTS idx_solman_tickets_parent_ticket 
  ON solman_tickets(parent_ticket_id, parent_ticket_type) 
  WHERE parent_ticket_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_solman_tickets_is_linked 
  ON solman_tickets(is_linked) 
  WHERE is_linked = true;

CREATE INDEX IF NOT EXISTS idx_solman_tickets_linked_status 
  ON solman_tickets(linked_ticket_status) 
  WHERE is_linked = true;

-- Add comments for documentation
COMMENT ON COLUMN ticket_details.parent_ticket_id IS 'ID of the parent ticket this ticket is linked to';
COMMENT ON COLUMN ticket_details.parent_ticket_type IS 'Type of parent ticket: glpi or solman';
COMMENT ON COLUMN ticket_details.is_linked IS 'Whether this ticket is linked to a parent ticket';
COMMENT ON COLUMN ticket_details.linked_ticket_status IS 'Status of linked ticket resolution process';
COMMENT ON COLUMN ticket_details.provided_resolution_steps IS 'Resolution steps provided from parent ticket';
COMMENT ON COLUMN ticket_details.resolution_provided_at IS 'Timestamp when resolution was provided from parent';
COMMENT ON COLUMN ticket_details.resolution_accepted_at IS 'Timestamp when user accepted the resolution';

COMMENT ON COLUMN solman_tickets.parent_ticket_id IS 'ID of the parent ticket this ticket is linked to';
COMMENT ON COLUMN solman_tickets.parent_ticket_type IS 'Type of parent ticket: glpi or solman';
COMMENT ON COLUMN solman_tickets.is_linked IS 'Whether this ticket is linked to a parent ticket';
COMMENT ON COLUMN solman_tickets.linked_ticket_status IS 'Status of linked ticket resolution process';
COMMENT ON COLUMN solman_tickets.provided_resolution_steps IS 'Resolution steps provided from parent ticket';
COMMENT ON COLUMN solman_tickets.resolution_provided_at IS 'Timestamp when resolution was provided from parent';
COMMENT ON COLUMN solman_tickets.resolution_accepted_at IS 'Timestamp when user accepted the resolution';

