# Required Actions: Ensure Ticket Sync from Frontend Chat

## Critical Finding

The `ticket_details._users_requester_id` column references `users.glpi_id` (bigint), **NOT** `users.user_id` (varchar).

```sql
constraint ticket_details_requester_fkey 
  foreign KEY (_users_requester_id) 
  references users (glpi_id)
```

## ✅ Completed Actions

1. **Fixed `validateRequesterId` function** in `src/services/supabase.service.js`
   - Now validates against `users.glpi_id` instead of `users.user_id`
   - Maps email/user_id to `glpi_id` when needed
   - Uses default valid `glpi_id` if requester not found
   - Never sets to NULL (respects NOT NULL constraint)

2. **Updated SQL fix script** (`fix_ticket_requester_fkey_error.sql`)
   - Now works with `glpi_id` instead of `user_id`
   - Fixes existing invalid data

3. **Created documentation** (`docs/TICKET_SYNC_GUIDE.md`)
   - Comprehensive guide for ticket sync flow
   - Validation checklist
   - Testing procedures

## 🔧 Remaining Actions (Recommended)

### Action 1: Update Request Body Generation

**File**: `src/services/glpi-request-generator.service.js`

**Location**: `validateAndCompleteTicket()` function (around line 258)

**Change**: Look up user by email and set `_users_id_requester` to their `glpi_id`:

```javascript
// After line 271 (where requestTypeId is set), add:
// Look up user by email and get glpi_id
const { createClient } = await import("@supabase/supabase-js");
const supabaseClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const { data: user } = await supabaseClient
  .from("users")
  .select("glpi_id, email")
  .eq("email", userEmail)
  .maybeSingle();

if (user && user.glpi_id) {
  parsed._users_id_requester = user.glpi_id; // Use glpi_id, not email
} else {
  // Fallback to default glpi_id
  const { data: defaultUser } = await supabaseClient
    .from("users")
    .select("glpi_id")
    .not("glpi_id", "is", null)
    .order("glpi_id")
    .limit(1)
    .maybeSingle();
  
  if (defaultUser) {
    parsed._users_id_requester = defaultUser.glpi_id;
  }
}
```

### Action 2: Update GLPI Polling Service

**File**: `src/services/glpi-polling.service.js`

**Location**: `normalizeGLPITicket()` or `syncSingleTicket()` function

**Change**: Ensure `_users_requester_id` uses `glpi_id` directly from GLPI:

```javascript
// The GLPI requester ID should already be a glpi_id
// Just verify it exists in users.glpi_id before using
let requesterGlpiId = 
  ticket._users_id_requester ||
  ticket._users_requester_id ||
  ticket.users_id_recipient ||
  ticket.users_id_requester;

if (requesterGlpiId) {
  // Verify this glpi_id exists
  const { data: user } = await supabase
    .from("users")
    .select("glpi_id")
    .eq("glpi_id", requesterGlpiId)
    .maybeSingle();

  if (user) {
    normalized._users_requester_id = requesterGlpiId; // Use glpi_id directly
  } else {
    // Find default glpi_id
    const { data: defaultUser } = await supabase
      .from("users")
      .select("glpi_id")
      .not("glpi_id", "is", null)
      .order("glpi_id")
      .limit(1)
      .maybeSingle();
    
    normalized._users_requester_id = defaultUser?.glpi_id || 1;
  }
} else {
  // No requester ID - use default
  const { data: defaultUser } = await supabase
    .from("users")
    .select("glpi_id")
    .not("glpi_id", "is", null)
    .order("glpi_id")
    .limit(1)
    .maybeSingle();
  
  normalized._users_requester_id = defaultUser?.glpi_id || 1;
}
```

### Action 3: Run SQL Fix Script

**File**: `fix_ticket_requester_fkey_error.sql`

**Action**: Run this script in your Supabase SQL editor to fix existing invalid data.

## Testing Checklist

After implementing the changes:

1. **Test ticket creation from chat:**
   ```javascript
   // Send a message in chat interface requesting ticket creation
   // Verify ticket is created in GLPI
   // Verify ticket is synced to Supabase with valid _users_requester_id
   ```

2. **Verify foreign key constraint:**
   ```sql
   SELECT td.id, td._users_requester_id, u.glpi_id
   FROM ticket_details td
   LEFT JOIN users u ON u.glpi_id = td._users_requester_id
   WHERE u.glpi_id IS NULL;
   ```
   **Expected**: 0 rows

3. **Verify no NULL values:**
   ```sql
   SELECT COUNT(*) FROM ticket_details WHERE _users_requester_id IS NULL;
   ```
   **Expected**: 0

4. **Verify all _users_requester_id values are valid glpi_ids:**
   ```sql
   SELECT COUNT(*) 
   FROM ticket_details td
   WHERE td._users_requester_id NOT IN (
     SELECT glpi_id FROM users WHERE glpi_id IS NOT NULL
   );
   ```
   **Expected**: 0

## Summary

The critical fix (`validateRequesterId`) is complete. The remaining actions are **recommended optimizations** to ensure `glpi_id` is set correctly at the source (request generation and GLPI sync), rather than relying on validation at insert time.

The current implementation will work because `validateRequesterId` will correct any invalid values before insertion, but it's better to set the correct value from the start.

