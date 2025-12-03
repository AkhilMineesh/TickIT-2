# How to Verify Installation Code Assignment

After assigning an installation code, here's where to check it:

## 1. In the UI (TickIT Application)

### Option A: In the Modal (Immediate)

After clicking "Assign Code":

- ✅ The modal should show a **success message**
- ✅ Installation code is **displayed** in a text box
- ✅ **Copy button** appears next to the code
- ✅ Download links are shown (Windows, Mac, Linux)
- ✅ Instructions for requester are displayed

**If you closed the modal:**

1. Click "Remote Support" button again on the same ticket
2. Modal will show "Installation code already assigned"
3. Code will be pre-filled and displayed

### Option B: In Ticket Conversations

1. **Open the ticket** you assigned the code to
2. **Scroll to conversations/chat section**
3. **Look for system message:**
   ```
   🔗 Remote Support: Installation code assigned. User should install DWAgent and enter the code.
   ```
4. This confirms the code was assigned and logged

---

## 2. In Supabase Database

### Check Agent Record

1. **Go to Supabase Dashboard:**

   - https://supabase.com/dashboard
   - Select your project
   - Go to **Table Editor**

2. **Open `dwservice_agents` table:**

   - You should see a new row with:
     - Your installation code
     - Ticket ID
     - Agent name
     - Status: "pending"
     - Created timestamp

3. **Or run SQL query:**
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
   ORDER BY created_at DESC
   LIMIT 5;
   ```

### Check Conversation Log

1. **Go to `ticket_conversations` table**
2. **Filter by your ticket ID**
3. **Look for system message** with remote support info

**Or run SQL:**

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
WHERE message LIKE '%Remote Support%'
ORDER BY created_at DESC
LIMIT 10;
```

---

## 3. Via API (Browser Console)

While on the ticket page, open browser console (F12) and run:

```javascript
// Replace YOUR_TICKET_ID with actual ticket ID
fetch("/api/remote-support/agent?ticketId=YOUR_TICKET_ID&ticketSource=glpi")
  .then((r) => r.json())
  .then((data) => {
    console.log("Agent Info:", data);
    if (data.success && data.agent) {
      console.log("Installation Code:", data.agent.installation_code);
      console.log("Status:", data.agent.device_status);
    }
  });
```

---

## 4. Quick Verification Steps

### Step 1: Check Modal

- [ ] Open ticket
- [ ] Click "Remote Support" button
- [ ] Modal shows code (if already assigned)

### Step 2: Check Database

- [ ] Go to Supabase → Table Editor
- [ ] Open `dwservice_agents` table
- [ ] Find your ticket ID
- [ ] Verify installation code matches

### Step 3: Check Conversations

- [ ] Open ticket in TickIT
- [ ] Scroll to conversations
- [ ] See system log entry

---

## What the Code Looks Like

The installation code from DWService typically:

- Is **alphanumeric**
- **10-20 characters** long
- Example format: `ABC123XYZ456` or `DW-12345-ABCDE`

---

## If You Can't Find It

1. **Check browser console** for errors
2. **Check server terminal** for database errors
3. **Verify migration was run** (tables exist)
4. **Check environment variables** are set
5. **Try assigning again** (it will show if already exists)

---

## Next: Share with Requester

Once verified, you need to:

1. **Copy the installation code**
2. **Share download links:**
   - Official Download Page: https://www.dwservice.net/en/download.html
     (Select your operating system: Windows, Mac, or Linux)
3. **Provide instructions** (shown in modal)
4. **Wait for device** to appear in DWService dashboard
