-- Update Software Team Members to Employee Role
-- This ensures team members are employees, not admins

UPDATE users
SET role = 'employee'
WHERE user_id IN ('software_member1', 'software_member2')
  AND role = 'admin';

-- Verify the update
SELECT 
  user_id,
  full_name,
  email,
  role,
  team_id,
  is_team_head,
  is_available
FROM users
WHERE user_id IN ('software_member1', 'software_member2');

