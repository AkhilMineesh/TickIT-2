-- Check if _users_id_assign column has any data before migration
-- Run this FIRST to see if you'll lose any data

SELECT 
  COUNT(*) as total_tickets,
  COUNT(_users_id_assign) as assigned_tickets,
  COUNT(*) - COUNT(_users_id_assign) as unassigned_tickets
FROM ticket_details;

-- If assigned_tickets > 0, you have data that will be lost
-- (But since it's INTEGER and user_id is VARCHAR, the data is incompatible anyway)

