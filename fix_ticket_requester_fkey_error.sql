-- =====================================================
-- Fix Ticket Details _users_requester_id Foreign Key Error
-- =====================================================
-- Problem: _users_requester_id references invalid glpi_id values
-- Solution: Map invalid requester IDs to valid glpi_id values
-- Note: _users_requester_id is BIGINT and references users.glpi_id (NOT user_id)
-- IMPORTANT: _users_requester_id has NOT NULL constraint - never set to NULL
-- =====================================================

-- Step 0: Get a valid default glpi_id to use as fallback
-- This ensures we always have a value to set (never NULL)
DO $$
DECLARE
  default_glpi_id BIGINT;
BEGIN
  -- Try to find glpi_id = 1 first
  SELECT glpi_id INTO default_glpi_id
  FROM public.users
  WHERE glpi_id = 1
  LIMIT 1;
  
  -- If not found, get the first available glpi_id
  IF default_glpi_id IS NULL THEN
    SELECT glpi_id INTO default_glpi_id
    FROM public.users
    WHERE glpi_id IS NOT NULL
    ORDER BY glpi_id
    LIMIT 1;
  END IF;
  
  -- If still no glpi_id found, we cannot proceed
  IF default_glpi_id IS NULL THEN
    RAISE EXCEPTION 'No valid glpi_id found in users table. Cannot proceed with fix.';
  END IF;
  
  RAISE NOTICE 'Using default glpi_id: %', default_glpi_id;
END $$;

-- 1. Fix existing records where _users_requester_id doesn't exist in users.glpi_id
--    Only update rows where we can find a valid mapped glpi_id
WITH mapped_requesters AS (
  SELECT DISTINCT
    td.id,
    u.glpi_id as mapped_glpi_id
  FROM public.ticket_details td
  INNER JOIN public.users u ON u.glpi_id = td._users_requester_id
  WHERE td._users_requester_id IS NOT NULL
    AND u.glpi_id IS NOT NULL
    AND td._users_requester_id NOT IN (
      SELECT glpi_id 
      FROM public.users 
      WHERE glpi_id IS NOT NULL
    )
)
UPDATE public.ticket_details td
SET 
  _users_requester_id = mr.mapped_glpi_id,
  updated_at = NOW()
FROM mapped_requesters mr
WHERE td.id = mr.id;

-- 2. For tickets where _users_requester_id doesn't match any glpi_id,
--    set to a valid default glpi_id (glpi_id = 1, or first available glpi_id)
--    This query ensures we ALWAYS set a valid value (never NULL)
WITH default_glpi AS (
  SELECT COALESCE(
    (SELECT glpi_id FROM public.users WHERE glpi_id = 1 LIMIT 1),
    (SELECT glpi_id FROM public.users WHERE glpi_id IS NOT NULL ORDER BY glpi_id LIMIT 1)
  ) as default_id
)
UPDATE public.ticket_details td
SET 
  _users_requester_id = dg.default_id,
  updated_at = NOW()
FROM default_glpi dg
WHERE 
  td._users_requester_id IS NOT NULL
  AND td._users_requester_id NOT IN (
    SELECT glpi_id 
    FROM public.users 
    WHERE glpi_id IS NOT NULL
  )
  AND dg.default_id IS NOT NULL;

-- 3. Verify the fix - Check for any remaining invalid assignments
--    This should return 0 rows if the fix was successful
SELECT 
  id,
  name,
  _users_requester_id,
  created_at
FROM public.ticket_details
WHERE 
  _users_requester_id IS NOT NULL 
  AND _users_requester_id NOT IN (
    SELECT glpi_id 
    FROM public.users 
    WHERE glpi_id IS NOT NULL
  );

-- 4. Check for any NULL values (should be 0 if NOT NULL constraint is enforced)
SELECT 
  COUNT(*) as null_requester_count
FROM public.ticket_details
WHERE _users_requester_id IS NULL;

-- =====================================================
-- Summary:
-- 1. Query #0: Validates that a default glpi_id exists
-- 2. Query #1: Maps invalid requester IDs to valid glpi_ids where possible
-- 3. Query #2: Sets invalid requester IDs to a valid default glpi_id (never NULL)
-- 4. Query #3: Verifies no invalid data remains
-- 5. Query #4: Checks for NULL values (should be 0)
-- 
-- Note: _users_requester_id must reference users.glpi_id (bigint), not users.user_id
-- =====================================================
