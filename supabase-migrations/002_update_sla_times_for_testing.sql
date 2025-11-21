-- Update existing SLA definitions to very short times for quick testing
-- Run this if you've already created the tables and want to update the times
-- NEW: 2 minute response, 4 minutes resolution for fast testing

UPDATE sla_definitions
SET 
  response_time = CASE 
    WHEN name = 'Standard SLA' THEN 2
    WHEN name = 'High Priority SLA' THEN 2
    WHEN name = 'Critical SLA' THEN 2
    ELSE response_time
  END,
  resolution_time = CASE 
    WHEN name = 'Standard SLA' THEN 4
    WHEN name = 'High Priority SLA' THEN 4
    WHEN name = 'Critical SLA' THEN 4
    ELSE resolution_time
  END,
  description = CASE 
    WHEN name = 'Standard SLA' THEN 'Standard SLA for regular tickets (TEST: 2min response, 4min resolution)'
    WHEN name = 'High Priority SLA' THEN 'Faster SLA for high priority tickets (TEST: 2min response, 4min resolution)'
    WHEN name = 'Critical SLA' THEN 'Immediate response for critical issues (TEST: 2min response, 4min resolution)'
    ELSE description
  END
WHERE name IN ('Standard SLA', 'High Priority SLA', 'Critical SLA');

