-- =====================================================
-- Fix Solman Tickets assigned_to Foreign Key Error
-- =====================================================
-- Problem: assigned_to = '-1' violates foreign key constraint
-- Solution: Set assigned_to to NULL when value is '-1' or invalid
-- =====================================================

-- Fix existing records where assigned_to = '-1' or invalid user_id
-- Set them to NULL (which is allowed by the constraint)
UPDATE public.solman_tickets
SET 
  assigned_to = NULL,
  updated_at = NOW()
WHERE 
  assigned_to = '-1' 
  OR assigned_to = '-1'::text
  OR (assigned_to IS NOT NULL 
      AND assigned_to NOT IN (
        SELECT user_id::text 
        FROM public.users 
        WHERE user_id IS NOT NULL
      ));

-- Verify the fix - Check for any remaining invalid assignments
-- This should return 0 rows if the fix was successful
SELECT 
  id,
  title,
  assigned_to,
  status,
  created_at
FROM public.solman_tickets
WHERE 
  assigned_to IS NOT NULL 
  AND assigned_to NOT IN (
    SELECT user_id::text 
    FROM public.users 
    WHERE user_id IS NOT NULL
  );

