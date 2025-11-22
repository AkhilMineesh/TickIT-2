-- Setup Team Assignments for Users
-- Based on your current users table

-- Assign Hardware Team Head
UPDATE users
SET team_id = 3, is_team_head = true, is_available = true
WHERE email = 'dinesh.hardware@gmail.com';

-- Assign Network Team Head
UPDATE users
SET team_id = 1, is_team_head = true, is_available = true
WHERE email = 'dinesh.network@gmail.com';

-- Assign Software Team Head
UPDATE users
SET team_id = 2, is_team_head = true, is_available = true
WHERE email = 'dinesh.software@gmail.com';

-- Assign regular admin to a team (or leave NULL if they're not support team)
-- UPDATE users
-- SET team_id = 2, is_available = true
-- WHERE email = 'dinesh@gmail.com';

-- Assign employee to a team (adjust team_id as needed: 1=Network, 2=Software, 3=Hardware)
-- UPDATE users
-- SET team_id = 2, is_available = true
-- WHERE email = 'akash@gmail.com';

-- Super admin typically doesn't need team assignment
-- (Leave team_id as NULL for super_admin_1)

-- Verify the assignments
SELECT 
  user_id,
  email,
  full_name,
  team_id,
  CASE 
    WHEN team_id = 1 THEN 'Network Team'
    WHEN team_id = 2 THEN 'Software Team'
    WHEN team_id = 3 THEN 'Hardware Team'
    ELSE 'No Team'
  END as team_name,
  is_team_head,
  is_available
FROM users
ORDER BY team_id, is_team_head DESC;

