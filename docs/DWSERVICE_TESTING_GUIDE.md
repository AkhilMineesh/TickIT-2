# DWService Integration Testing Guide

This guide will help you test the DWService remote desktop integration step by step.

## Prerequisites Checklist

Before testing, ensure you have:

- [ ] DWService account created and logged in
- [ ] Database migration run (`025_create_dwservice_agents.sql`)
- [ ] Environment variables set (`DWSERVICE_ENABLED=true`)
- [ ] Development server running (`npm run dev`)
- [ ] At least one test ticket (unresolved)
- [ ] Support employee or admin account to test with

---

## Step 1: Verify Database Setup

### Check if tables exist

1. **Open Supabase Dashboard:**

   - Go to your Supabase project
   - Navigate to **SQL Editor**

2. **Run this query:**

   ```sql
   SELECT table_name
   FROM information_schema.tables
   WHERE table_schema = 'public'
   AND table_name IN ('dwservice_agents', 'dwservice_connection_logs');
   ```

3. **Expected Result:**

   - Should return 2 rows: `dwservice_agents` and `dwservice_connection_logs`

4. **If tables don't exist:**
   - Run the migration: `supabase-migrations/025_create_dwservice_agents.sql`
   - Copy the SQL content and run it in Supabase SQL Editor

---

## Step 2: Verify Environment Variables

### Check `.env.local` file

1. **Open `.env.local` in TickIT directory:**

   ```env
   DWSERVICE_ENABLED=true
   DWSERVICE_SERVER_URL=https://www.dwservice.net
   ```

2. **Verify in code:**

   - Restart your dev server after adding/updating env vars
   - Check terminal for any errors

3. **Test via API:**
   ```bash
   # In browser console or Postman
   # This should work if env vars are loaded
   ```

---

## Step 3: Create Agent in DWService Dashboard

### Get an installation code

1. **Log in to DWService:**

   - Go to https://www.dwservice.net
   - Log in with your account

2. **Create a new agent:**

   - Navigate to **"Agents"** section
   - Click **"Create New Agent"** or **"Add Agent"**
   - Give it a test name: `Test-Agent-001`
   - **Copy the installation code** (it will look like: `ABC123XYZ456`)

3. **Note the code:**
   - Keep this code handy - you'll need it in the next step
   - Example format: Usually alphanumeric, 10-20 characters

---

## Step 4: Test UI - Assign Installation Code

### Test the Remote Support button

1. **Start your dev server:**

   ```bash
   cd TickIT
   npm run dev
   ```

2. **Log in as support staff:**

   - Use a support employee or admin account
   - Navigate to a ticket (must be unresolved)

3. **Open ticket details:**

   - Click on any unresolved ticket
   - Look for the **"Remote Support"** button (blue button in footer)

4. **Click "Remote Support" button:**

   - Modal should open
   - Should show ticket ID
   - Should have input field for installation code

5. **Enter installation code:**

   - Paste the code you copied from DWService dashboard
   - Optionally enter an agent name: `Test-Agent-001`
   - Click **"Assign Code"**

6. **Expected Result:**
   - Success message should appear
   - Installation code should be displayed
   - Copy button should work
   - Download links should be visible

---

## Step 5: Verify Database Entry

### Check if agent was saved

1. **Open Supabase Dashboard:**

   - Go to **Table Editor**
   - Select `dwservice_agents` table

2. **Check for new entry:**

   - Should see a new row with:
     - `installation_code` matching what you entered
     - `ticket_id` matching the ticket you used
     - `device_status` = `pending`
     - `agent_name` = name you entered (or default)

3. **Or run SQL query:**
   ```sql
   SELECT * FROM dwservice_agents
   ORDER BY created_at DESC
   LIMIT 1;
   ```

---

## Step 6: Verify Ticket Conversation Log

### Check if session was logged

1. **In Supabase:**

   - Go to `ticket_conversations` table
   - Filter by the ticket ID you used

2. **Look for entry:**

   - Should see a system message: `🔗 Remote Support: Installation code assigned...`
   - `message_type` = `system`
   - `sender_type` = `team`
   - `metadata` should contain agent info

3. **In TickIT UI:**
   - Open the ticket you used
   - Check the conversations/chat section
   - Should see the remote support log entry

---

## Step 7: Test Agent Retrieval API

### Verify API endpoint works

1. **Get agent info:**

   ```bash
   # In browser console (F12) while logged in:
   fetch('/api/remote-support/agent?ticketId=YOUR_TICKET_ID&ticketSource=glpi')
     .then(r => r.json())
     .then(console.log)
   ```

2. **Expected Response:**
   ```json
   {
     "success": true,
     "agent": {
       "id": "...",
       "installation_code": "ABC123XYZ456",
       "agent_name": "Test-Agent-001",
       "device_status": "pending",
       "ticket_id": YOUR_TICKET_ID,
       ...
     }
   }
   ```

---

## Step 8: Test Modal State Persistence

### Check if modal remembers existing agent

1. **Close and reopen modal:**

   - Close the Remote Support modal
   - Click "Remote Support" button again

2. **Expected Behavior:**
   - Modal should show existing agent info
   - Installation code should be pre-filled
   - Should show "Installation code already assigned" message
   - Should display agent status

---

## Step 9: Test Error Handling

### Test invalid scenarios

1. **Test empty code:**

   - Open modal
   - Leave installation code empty
   - Click "Assign Code"
   - Should show error: "Please enter an installation code"

2. **Test duplicate code (if applicable):**

   - Try assigning the same code to another ticket
   - Should show error if code is already assigned

3. **Test with resolved ticket:**
   - Try to assign code to a resolved/closed ticket
   - Button should not appear (or should be disabled)

---

## Step 10: Test Installation Instructions

### Verify download links work

1. **In the modal:**

   - After assigning code, check download links section
   - Should show links for Windows, Mac, Linux

2. **Test links:**

   - Click each download link
   - Should open DWService download page
   - Links should be valid

3. **Verify instructions:**
   - Check that installation steps are clear
   - Instructions should match actual DWService workflow

---

## Step 11: Test DWService Dashboard Link

### Verify dashboard opens

1. **Click "Open DWService Dashboard" button:**

   - Should open https://www.dwservice.net/dashboard in new tab
   - Should be logged in (if you're logged in)

2. **Verify agent appears:**
   - In DWService dashboard, go to "Agents"
   - Your test agent should be listed
   - Status should match what's in TickIT

---

## Step 12: Full End-to-End Test (Optional)

### Simulate complete workflow

1. **Assign code to ticket** (already done)

2. **Simulate user installation:**

   - Download DWAgent (you can skip actual installation for testing)
   - Note: Actual installation requires the installation code

3. **Check device status update:**

   - In DWService dashboard, when device connects, status changes
   - You can manually update status in database to test:
     ```sql
     UPDATE dwservice_agents
     SET device_status = 'available'
     WHERE installation_code = 'YOUR_CODE';
     ```

4. **Test connection logging:**
   - When you connect from DWService dashboard, it should log
   - Check `dwservice_connection_logs` table
   - Check ticket conversations for connection logs

---

## Troubleshooting Common Issues

### Button Not Showing

**Check:**

- ✅ Logged in as support employee or admin?
- ✅ Ticket is unresolved?
- ✅ `DWSERVICE_ENABLED=true` in env?
- ✅ Dev server restarted after adding env vars?

**Fix:**

```bash
# Restart dev server
npm run dev
```

### Installation Code Not Saving

**Check:**

- ✅ Database migration run?
- ✅ Tables exist?
- ✅ No console errors?

**Fix:**

```sql
-- Verify tables exist
SELECT * FROM dwservice_agents LIMIT 1;
```

### API Errors

**Check browser console (F12):**

- Look for error messages
- Check Network tab for failed requests
- Verify API endpoint URLs

**Common errors:**

- `401 Unauthorized` - Not logged in
- `404 Not Found` - API route doesn't exist
- `500 Internal Server Error` - Check server logs

### Modal Not Opening

**Check:**

- ✅ Button click handler working?
- ✅ No JavaScript errors in console?
- ✅ Modal component imported correctly?

---

## Verification Checklist

After testing, verify:

- [ ] Database tables exist and are accessible
- [ ] Environment variables are loaded
- [ ] Remote Support button appears on tickets
- [ ] Modal opens and accepts installation code
- [ ] Installation code is saved to database
- [ ] Ticket conversation logs the assignment
- [ ] Agent info can be retrieved via API
- [ ] Modal shows existing agent on reopen
- [ ] Download links are valid
- [ ] Dashboard link opens correctly
- [ ] Error handling works for invalid inputs

---

## Next Steps After Testing

Once basic functionality is verified:

1. **Test with real user:**

   - Assign code to a real ticket
   - Have user install DWAgent
   - Verify device appears in DWService dashboard

2. **Test connection:**

   - Connect to device from DWService dashboard
   - Verify connection is logged in ticket

3. **Monitor logs:**

   - Check `dwservice_connection_logs` table
   - Verify all connections are tracked

4. **Test edge cases:**
   - Multiple agents per ticket (should prevent)
   - Agent status updates
   - Connection termination

---

## Quick Test Script

Run this in browser console while on a ticket page:

```javascript
// Test 1: Check if button exists
const remoteBtn = document.querySelector('button:has-text("Remote Support")');
console.log("Remote Support button:", remoteBtn ? "Found ✅" : "Not found ❌");

// Test 2: Check API endpoint
fetch("/api/remote-support/agent?ticketId=YOUR_TICKET_ID&ticketSource=glpi")
  .then((r) => r.json())
  .then((data) =>
    console.log("Agent API:", data.success ? "Working ✅" : "Error ❌", data)
  );

// Test 3: Check environment
console.log(
  "DWService enabled:",
  process.env.DWSERVICE_ENABLED || "Check .env.local"
);
```

---

## Success Criteria

✅ **Integration is working if:**

- Button appears on unresolved tickets
- Modal opens and accepts installation code
- Code is saved to database
- Ticket conversation logs the assignment
- Agent info can be retrieved
- No console errors
- All API endpoints respond correctly

If all these pass, your integration is working! 🎉
