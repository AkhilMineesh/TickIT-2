-- Enable 24/7 SLA for Testing (Including Weekends)
-- This updates all active SLA definitions to work 24/7 including Saturday and Sunday
-- Run this in your Supabase SQL editor for testing purposes

-- Update all active SLA definitions to:
-- - Business days: All days (1=Monday through 7=Sunday)
-- - Business hours: 0 (midnight) to 24 (end of day) = 24/7
UPDATE sla_definitions
SET 
  business_days = ARRAY[1,2,3,4,5,6,7], -- All days: Monday through Sunday
  business_hours_start = 0,              -- Start at midnight (00:00)
  business_hours_end = 24,               -- End at midnight (24:00) = 24/7
  description = description || ' [TEST MODE: 24/7 including weekends]',
  updated_at = NOW()
WHERE is_active = true;

-- Verify the update
SELECT 
  id,
  name,
  business_days,
  business_hours_start,
  business_hours_end,
  description
FROM sla_definitions
WHERE is_active = true;

