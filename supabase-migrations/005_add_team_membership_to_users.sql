-- Add team membership fields to users table
-- This enables team-based ticket assignment and workload management
-- Team IDs: 1=Network Team, 2=Software Team, 3=Hardware Team

-- Add team_id column (references team assignment)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS team_id INTEGER;

-- Add is_team_head column (marks team head/admin for that team)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_team_head BOOLEAN DEFAULT false;

-- Add is_available column (tracks if member is available for new assignments)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_available BOOLEAN DEFAULT true;

-- Add glpi_user_id column (GLPI user ID for assignment, if different from user_id)
-- This is useful if your user_id doesn't match GLPI's user ID system
ALTER TABLE users
ADD COLUMN IF NOT EXISTS glpi_user_id INTEGER;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_team_id 
ON users(team_id) 
WHERE team_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_team_head 
ON users(team_id, is_team_head) 
WHERE is_team_head = true;

CREATE INDEX IF NOT EXISTS idx_users_available 
ON users(team_id, is_available) 
WHERE is_available = true AND team_id IS NOT NULL;

-- Add comments for documentation
COMMENT ON COLUMN users.team_id IS 'Team ID: 1=Network, 2=Software, 3=Hardware. NULL for non-support users.';
COMMENT ON COLUMN users.is_team_head IS 'True if user is the team head/admin for their team';
COMMENT ON COLUMN users.is_available IS 'True if member is available for new ticket assignments';
COMMENT ON COLUMN users.glpi_user_id IS 'GLPI user ID for ticket assignment (if different from user_id)';

