# Ticket Sync Guide: Ensuring Tickets are Synced to Supabase from Frontend Chat

## Overview

This guide explains how to ensure tickets created from the frontend chat interface are properly synced to Supabase with correct foreign key relationships.

## Critical Schema Information

### Foreign Key Constraint

```sql
constraint ticket_details_requester_fkey 
  foreign KEY (_users_requester_id) 
  references users (glpi_id) 
  on update CASCADE 
  on delete set null
```

**IMPORTANT**: 
- `_users_requester_id` is `BIGINT NOT NULL`
- It references `users.glpi_id` (NOT `users.user_id`)
- `users.glpi_id` is `BIGINT` (nullable)
- `users.user_id` is `VARCHAR` (text)

## Ticket Creation Flow

### 1. User Request in Chat Interface

When a user sends a message in the chat interface (`src/components/ChatInterface.jsx`):

```javascript
// User message triggers ticket creation
const res = await fetch("/api/chatreq", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    message: userMessage,
    user_email: userEmail, // This is used to find the user
    skip_kb_search: false,
  }),
});
```

### 2. API Route Processing

The `/api/chatreq` route calls `processUserRequest()` in `src/services/pipeline.service.js`:

```javascript
// In src/app/api/chatreq/route.js
const result = await processUserRequest(
  message,
  "chat",
  userEmail, // Pass user email to identify the requester
  skipKB
);
```

### 3. Request Body Generation

`generateGLPIRequestBody()` in `src/services/glpi-request-generator.service.js` creates the ticket payload:

```javascript
// The AI generates a request body with:
{
  "_users_id_requester": userEmail, // Email is used initially
  // ... other fields
}
```

### 4. GLPI API Call

The ticket is created in GLPI first:

```javascript
// In pipeline.service.js
glpiResponse = await glpi.createTicket(requestBody);
```

### 5. Supabase Sync

After GLPI creation, the ticket is synced to Supabase:

```javascript
// In pipeline.service.js
await executeTicketAction(action, supabasePayload);
```

## Critical Fix Required: `validateRequesterId` Function

The `validateRequesterId` function in `src/services/supabase.service.js` **MUST** be updated to ensure `_users_requester_id` is set to a valid `glpi_id` (bigint), not `user_id` (varchar).

### Current Issue

The current implementation tries to validate against `user_id`, but the foreign key constraint requires `glpi_id`.

### Required Fix

```javascript
async function validateRequesterId(record) {
  if (!record._users_requester_id) {
    // If no requester ID provided, find user by email and get their glpi_id
    // This should be handled at the request generation stage
    return record;
  }

  const requesterId = record._users_requester_id;

  // Check if this is already a valid glpi_id
  const { data: userByGlpiId, error: glpiError } = await supabase
    .from("users")
    .select("glpi_id")
    .eq("glpi_id", requesterId)
    .maybeSingle();

  if (!glpiError && userByGlpiId) {
    // Already a valid glpi_id, return as-is
    return record;
  }

  // If requesterId is an email or user_id, find the corresponding glpi_id
  let glpiId = null;

  // Try to find by email (if requesterId is an email)
  const { data: userByEmail } = await supabase
    .from("users")
    .select("glpi_id, user_id, email")
    .eq("email", requesterId)
    .maybeSingle();

  if (userByEmail && userByEmail.glpi_id) {
    glpiId = userByEmail.glpi_id;
    console.log(`✅ Mapped email ${requesterId} to glpi_id ${glpiId}`);
  } else {
    // Try to find by user_id (if requesterId is a user_id)
    const { data: userByUserId } = await supabase
      .from("users")
      .select("glpi_id, user_id")
      .eq("user_id", requesterId)
      .maybeSingle();

    if (userByUserId && userByUserId.glpi_id) {
      glpiId = userByUserId.glpi_id;
      console.log(`✅ Mapped user_id ${requesterId} to glpi_id ${glpiId}`);
    }
  }

  // If still no glpi_id found, use a default valid glpi_id
  if (!glpiId) {
    // Find a default user with a valid glpi_id
    const { data: defaultUser } = await supabase
      .from("users")
      .select("glpi_id")
      .not("glpi_id", "is", null)
      .order("glpi_id")
      .limit(1)
      .maybeSingle();

    if (defaultUser) {
      glpiId = defaultUser.glpi_id;
      console.warn(
        `⚠️ Requester ID ${requesterId} not found, using default glpi_id ${glpiId} for ticket ${record.id || 'new'}`
      );
    } else {
      throw new Error(
        "No valid glpi_id found in users table. Cannot create ticket."
      );
    }
  }

  // Set _users_requester_id to the valid glpi_id
  record._users_requester_id = glpiId;
  return record;
}
```

## Required Actions for Ticket Sync

### Action 1: Update `validateRequesterId` Function

Update `src/services/supabase.service.js` to ensure `_users_requester_id` is always a valid `glpi_id`:

1. Check if `requesterId` is already a valid `glpi_id`
2. If not, try to find user by email and get their `glpi_id`
3. If not found, try to find user by `user_id` and get their `glpi_id`
4. If still not found, use a default valid `glpi_id` from the users table
5. **Never set to NULL** (NOT NULL constraint)

### Action 2: Update Request Body Generation

In `src/services/glpi-request-generator.service.js`, when generating the request body:

1. Look up the user by email
2. Get their `glpi_id`
3. Set `_users_id_requester` to the `glpi_id` (not email)

```javascript
// In generateCreateRequestWithAI or validateAndCompleteTicket
// Look up user by email and get glpi_id
const { data: user } = await supabase
  .from("users")
  .select("glpi_id, user_id, email")
  .eq("email", userEmail)
  .maybeSingle();

if (user && user.glpi_id) {
  parsed._users_id_requester = user.glpi_id; // Use glpi_id, not email
} else {
  // Fallback to default glpi_id
  const { data: defaultUser } = await supabase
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

### Action 3: Update GLPI Polling Service

In `src/services/glpi-polling.service.js`, ensure that when syncing tickets from GLPI:

1. The GLPI requester ID is used directly as `glpi_id`
2. Verify it exists in `users.glpi_id` before inserting
3. If not found, map to a valid `glpi_id` or use default

```javascript
// In normalizeGLPITicket or syncSingleTicket
let requesterGlpiId = 
  ticket._users_id_requester ||
  ticket._users_requester_id ||
  ticket.users_id_recipient ||
  ticket.users_id_requester;

// Verify this glpi_id exists in users table
if (requesterGlpiId) {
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

### Action 4: Run SQL Fix Script

Run `fix_ticket_requester_fkey_error.sql` to fix existing invalid data:

```sql
-- This script will:
-- 1. Map invalid _users_requester_id values to valid glpi_ids
-- 2. Set any remaining invalid values to a default valid glpi_id
-- 3. Verify no invalid data remains
```

## Validation Checklist

Before deploying, ensure:

- [ ] `validateRequesterId` function uses `glpi_id` for validation
- [ ] Request body generation sets `_users_id_requester` to `glpi_id` (not email)
- [ ] GLPI polling service uses `glpi_id` directly from GLPI tickets
- [ ] All existing invalid data is fixed using the SQL script
- [ ] No NULL values are set for `_users_requester_id` (NOT NULL constraint)
- [ ] All `_users_requester_id` values exist in `users.glpi_id`

## Testing

1. **Create a ticket from chat interface:**
   - Send a message requesting ticket creation
   - Verify ticket is created in GLPI
   - Verify ticket is synced to Supabase with valid `_users_requester_id`

2. **Check foreign key constraint:**
   ```sql
   SELECT td.id, td._users_requester_id, u.glpi_id
   FROM ticket_details td
   LEFT JOIN users u ON u.glpi_id = td._users_requester_id
   WHERE u.glpi_id IS NULL;
   ```
   This should return 0 rows.

3. **Verify no NULL values:**
   ```sql
   SELECT COUNT(*) FROM ticket_details WHERE _users_requester_id IS NULL;
   ```
   This should return 0.

## Summary

The key points to remember:

1. **`_users_requester_id` must be a `glpi_id` (bigint)**, not a `user_id` (varchar) or email
2. **Always validate** that the `glpi_id` exists in `users.glpi_id` before inserting
3. **Never set to NULL** - use a default valid `glpi_id` if the requester cannot be found
4. **Update all code paths** that set `_users_requester_id` to ensure they use `glpi_id`

