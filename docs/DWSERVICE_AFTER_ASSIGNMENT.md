# What Happens After Assigning Installation Code

This document explains what happens in the system after you assign a DWService installation code to a ticket.

## Immediate Actions (Automatic)

### 1. Database Entry Created

**Table:** `dwservice_agents`

A new record is created with:

- `installation_code` - The code you entered
- `agent_name` - Name you provided (or auto-generated)
- `ticket_id` - Linked to the ticket
- `ticket_source` - "glpi" or "sap"
- `assigned_to_user_id` - Requester's user ID
- `assigned_by_user_id` - Your user ID (support staff)
- `device_status` - Set to "pending"
- `created_at` - Timestamp

**You can verify this in Supabase:**

```sql
SELECT * FROM dwservice_agents
WHERE ticket_id = YOUR_TICKET_ID
ORDER BY created_at DESC
LIMIT 1;
```

### 2. Ticket Conversation Logged

**Table:** `ticket_conversations`

A system message is automatically added:

- **Message:** `🔗 Remote Support: Installation code assigned. User should install DWAgent and enter the code.`
- **Type:** System message
- **Sender:** Support team
- **Metadata:** Contains agent ID and action type

**You can see this:**

- In the ticket's conversation/chat section
- In Supabase `ticket_conversations` table

### 3. Modal Updates

The Remote Support modal shows:

- ✅ Success message
- Installation code displayed (with copy button)
- Download links (Windows, Mac, Linux)
- Instructions for requester
- Agent status information

---

## Next Steps (Manual)

### For Support Staff:

1. **Copy the Installation Code:**

   - Click the "Copy" button in the modal
   - Or manually copy the code

2. **Share with Requester:**

   - Send via email, chat, or phone
   - Include download links
   - Provide installation instructions

3. **Wait for Device to Appear:**

   - Go to DWService dashboard
   - Check "Agents" section
   - Device will show as "Available" when requester installs DWAgent

4. **Connect to Device:**
   - Click "Connect" in DWService dashboard
   - Session will be logged in ticket

### For Requester (End User):

1. **Receive Installation Code:**

   - Get code from support staff
   - Get download link for your OS

2. **Download DWAgent:**

   - Official Download Page: https://www.dwservice.net/en/download.html
     (Select your operating system: Windows, Mac, or Linux)

3. **Install DWAgent:**

   - Run installer
   - Select "Enter installation code"
   - Enter the code provided
   - Complete installation

4. **Device Ready:**
   - Device appears in support dashboard
   - Support staff can now connect

---

## Database Status Updates

### Device Status Flow:

1. **"pending"** - Initial state after code assignment
2. **"installing"** - When requester starts installation (optional, can be set manually)
3. **"available"** - Device is ready and online
4. **"in_use"** - Support staff is connected
5. **"offline"** - Device disconnected

### Connection Logs:

**Table:** `dwservice_connection_logs`

When support staff connects:

- New log entry created
- `connection_started_at` timestamp
- `status` = "active"

When connection ends:

- `connection_ended_at` timestamp
- `duration_seconds` calculated
- `status` = "completed" or "terminated"

---

## Troubleshooting "Internal Server Error"

If you get an "Internal server error" after clicking "Assign Code":

### Check 1: Database Migration

**Verify tables exist:**

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('dwservice_agents', 'dwservice_connection_logs');
```

**If missing, run migration:**

- File: `supabase-migrations/025_create_dwservice_agents.sql`
- Run in Supabase SQL Editor

### Check 2: Environment Variables

**Verify in `.env.local`:**

```env
NEXT_PUBLIC_SUPABASE_URL=your_url
SUPABASE_SERVICE_ROLE_KEY=your_key
DWSERVICE_ENABLED=true
```

**Restart dev server** after adding/updating env vars.

### Check 3: Server Logs

**Check terminal/console for errors:**

- Look for Supabase connection errors
- Check for missing environment variables
- Look for database permission errors

**Common errors:**

- `Supabase environment variables not configured` - Missing env vars
- `relation "dwservice_agents" does not exist` - Migration not run
- `permission denied` - RLS policy issue

### Check 4: User Information

**Verify user is passed correctly:**

- Check browser console (F12) → Network tab
- Look at the request payload
- Ensure `user` object is included

### Check 5: Database Permissions

**Verify RLS policies:**

```sql
-- Check if policies exist
SELECT * FROM pg_policies
WHERE tablename = 'dwservice_agents';
```

**If missing, re-run migration** (it includes DROP IF EXISTS now)

---

## Verification Checklist

After assigning code, verify:

- [ ] Entry in `dwservice_agents` table
- [ ] Log entry in `ticket_conversations` table
- [ ] Modal shows success state
- [ ] Installation code is displayed
- [ ] Copy button works
- [ ] Download links are visible
- [ ] No errors in browser console
- [ ] No errors in server terminal

---

## What to Check in Supabase

### 1. Agent Record

```sql
SELECT
  id,
  agent_name,
  installation_code,
  ticket_id,
  ticket_source,
  device_status,
  assigned_by_user_id,
  created_at
FROM dwservice_agents
WHERE ticket_id = YOUR_TICKET_ID;
```

### 2. Conversation Log

```sql
SELECT
  id,
  ticket_id,
  message,
  message_type,
  sender_type,
  metadata,
  created_at
FROM ticket_conversations
WHERE ticket_id = YOUR_TICKET_ID
AND message_type = 'system'
ORDER BY created_at DESC
LIMIT 5;
```

### 3. Connection Logs (after connecting)

```sql
SELECT
  id,
  agent_id,
  ticket_id,
  connected_by_user_id,
  connection_started_at,
  connection_ended_at,
  duration_seconds,
  status
FROM dwservice_connection_logs
WHERE ticket_id = YOUR_TICKET_ID
ORDER BY connection_started_at DESC;
```

---

## Common Issues

### Issue: "Internal server error"

**Possible causes:**

1. Database migration not run
2. Missing environment variables
3. Supabase connection issue
4. RLS policy blocking insert

**Solution:**

1. Check server terminal for detailed error
2. Verify migration was run
3. Check environment variables
4. Verify RLS policies exist

### Issue: Code not saving

**Check:**

- Browser console for errors
- Network tab for failed requests
- Server terminal for database errors

### Issue: Conversation not logged

**Check:**

- `ticket_conversations` table exists
- No errors in `logRemoteSession` function
- Check server logs

---

## Success Indicators

✅ **Everything worked if:**

- Modal shows success message
- Installation code is displayed
- No errors in console
- Database entry exists
- Conversation log entry exists

If all these are true, the assignment was successful! 🎉
