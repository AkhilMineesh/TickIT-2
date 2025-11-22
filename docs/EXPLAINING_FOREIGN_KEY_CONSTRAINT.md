# Understanding `_users_requester_id` NOT NULL Constraint

## What is `_users_requester_id`?

`_users_requester_id` is a column in the `ticket_details` table that stores the ID of the user who **requested/created** the ticket. It's a foreign key that links each ticket to a user in the `users` table.

```
ticket_details table:
├── id (ticket ID)
├── name (ticket title)
├── content (ticket description)
├── _users_requester_id ← References users.user_id
└── ... (other fields)
```

## What is a NOT NULL Constraint?

A **NOT NULL constraint** means the database **requires** this field to have a value - it cannot be empty or `null`.

```sql
-- Example of NOT NULL constraint
_users_requester_id INTEGER NOT NULL REFERENCES users(user_id)
```

This means:
- ✅ **Valid**: `_users_requester_id = 5` (user ID 5 exists)
- ❌ **Invalid**: `_users_requester_id = NULL` (empty value)
- ❌ **Invalid**: `_users_requester_id = 999` (user ID 999 doesn't exist)

## What is a Foreign Key Constraint?

A **foreign key constraint** ensures that the value in `_users_requester_id` must exist in the `users` table.

```sql
-- Foreign key constraint
CONSTRAINT ticket_details_requester_fkey 
  FOREIGN KEY (_users_requester_id) 
  REFERENCES users(user_id)
```

This means:
- ✅ **Valid**: `_users_requester_id = 2` if user with `user_id = 2` exists in `users` table
- ❌ **Invalid**: `_users_requester_id = 2` if user with `user_id = 2` does NOT exist

## The Error You Encountered

```
Error: insert or update on table "ticket_details" violates foreign key constraint 
       "ticket_details_requester_fkey"
Details: Key (_users_requester_id)=(2) is not present in table "users".
```

### What Happened:

1. **GLPI Ticket** had `users_id_recipient = 2` (GLPI user ID)
2. **Sync Code** tried to insert ticket with `_users_requester_id = 2` (GLPI ID)
3. **Supabase** checked: Does `user_id = 2` exist in `users` table? **NO** ❌
4. **Database** rejected the insert because:
   - Foreign key constraint: User ID 2 doesn't exist
   - NOT NULL constraint: Can't set it to NULL either

### Why This Happened:

The sync code was using **GLPI user IDs** directly, but Supabase expects **Supabase user IDs**:

```
GLPI System:           Supabase System:
users.id = 2    ❌     users.user_id = 5
                       users.glpi_id = 2  ✅
```

## The Solution

We fixed it by:

1. **Mapping GLPI ID → Supabase ID**:
   ```javascript
   // Before (WRONG):
   _users_requester_id = 2  // GLPI user ID
   
   // After (CORRECT):
   _users_requester_id = 5  // Supabase user_id (where glpi_id = 2)
   ```

2. **Auto-creating missing users**:
   - Check if user exists in Supabase by `glpi_id`
   - If not, fetch from GLPI and create in Supabase
   - Use the new Supabase `user_id` for the foreign key

3. **Handling edge cases**:
   - If user can't be found/created, set to `null` (only if constraint allows)

## Current Implementation

```javascript
// In glpi-polling.service.js

async getSupabaseUserIdFromGlpiId(glpiUserId) {
  // 1. Check if user exists in Supabase by glpi_id
  const existingUser = await supabase
    .from("users")
    .select("user_id")
    .eq("glpi_id", glpiUserId)
    .single();
  
  if (existingUser) {
    return existingUser.user_id; // Return Supabase ID
  }
  
  // 2. Fetch from GLPI and create in Supabase
  const glpiUser = await glpi.request(`/User/${glpiUserId}`);
  const newUser = await supabase
    .from("users")
    .insert({
      glpi_id: glpiUser.id,
      username: glpiUser.name,
      email: glpiUser.email,
      // ... other fields
    });
  
  return newUser.user_id; // Return new Supabase ID
}
```

## Summary

| Concept | Meaning |
|---------|---------|
| **NOT NULL** | Field must have a value (cannot be empty) |
| **Foreign Key** | Value must exist in another table |
| **`_users_requester_id`** | Links ticket to the user who created it |
| **The Problem** | Using GLPI IDs instead of Supabase IDs |
| **The Fix** | Map GLPI ID → Supabase ID before inserting |

## Why NOT NULL?

The NOT NULL constraint ensures:
- ✅ Every ticket has a requester (data integrity)
- ✅ You can always join tickets with users
- ✅ Reports/queries won't break due to missing requester info

However, if your database allows NULL for this field, you could:
- Set `_users_requester_id = NULL` for tickets with unknown requesters
- But this might break queries that expect a requester

## Check Your Database Schema

To see if `_users_requester_id` allows NULL, run:

```sql
-- In Supabase SQL Editor
SELECT 
  column_name,
  is_nullable,
  data_type
FROM information_schema.columns
WHERE table_name = 'ticket_details' 
  AND column_name = '_users_requester_id';
```

If `is_nullable = 'NO'`, then NULL is not allowed (NOT NULL constraint is active).

