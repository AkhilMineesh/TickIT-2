# How to Test Verification Integration

## 🎯 Quick Test Steps

### Option 1: Via Chat Interface (Recommended)

1. **Go to Chat Interface:**

   - Navigate to: `/` (home page) or wherever your chat is
   - Or look for "Chat" in the navigation

2. **Send a Password Reset Request:**

   ```
   "I forgot my password, please reset it"
   ```

   or

   ```
   "Can you reset my password? I can't login"
   ```

3. **Wait for Ticket Creation:**

   - System creates a ticket
   - AI analyzes it
   - If it detects password reset → Verification required

4. **View the Ticket:**

   - Click on the ticket link/ID
   - Or go to: `/tickets/[ticket-id]`
   - Or check your dashboard: `/employee` or `/support`

5. **Look for Verification Banner:**

   - At the top of ticket details
   - Blue banner saying "Verification Required"
   - Button: "Verify via Email"

6. **Test Verification:**
   - Click "Verify via Email"
   - Check email/console for code
   - Enter 6-digit code
   - Password resets automatically
   - Ticket status → "Solved"

---

### Option 2: Direct Ticket Creation

1. **Create Ticket via API or Database:**

   ```sql
   -- Or use the chat interface
   INSERT INTO ticket_details (
     name,
     status_id,
     _users_requester_id,
     ...
   ) VALUES (
     'I forgot my password',
     1, -- New
     'emp_1', -- Your user_id
     ...
   );
   ```

2. **Trigger Auto-Resolution:**

   - The system should auto-detect password reset
   - Or manually trigger: Check if ticket gets processed

3. **View Ticket:**
   - Go to `/tickets/[ticket-id]`
   - Look for verification banner

---

## 📍 Where to Check

### 1. **Ticket Detail Page**

- **URL:** `/tickets/[ticket-id]`
- **What to look for:**
  - Blue banner at top: "Verification Required"
  - Status: "Pending Verification" (if verification needed)
  - Button: "Verify via Email"

### 2. **Support Dashboard**

- **URL:** `/support` or `/employee`
- **What to look for:**
  - Ticket with status "Pending Verification"
  - Click on ticket to see details

### 3. **Console Logs**

- Check browser console for:
  - `🔐 Action requires verification`
  - `📧 Verification code sent`
  - `✅ Code verified`
  - `🔐 Password reset successful`

### 4. **Database Check**

```sql
-- Check if verification_info is stored
SELECT id, name, status_label, verification_info
FROM ticket_details
WHERE verification_info IS NOT NULL;

-- Should show JSON like:
-- {"requiresVerification": true, "method": "email", ...}
```

---

## 🧪 Step-by-Step Test

### Step 1: Create Test Ticket

**Via Chat:**

1. Open chat interface
2. Type: `"I forgot my password"`
3. Submit

**Or via API:**

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "I forgot my password, please reset it",
    "email": "akashbalachandar.bmp@gmail.com"
  }'
```

### Step 2: Check Ticket Status

1. Go to ticket list: `/employee/tickets` or `/support`
2. Find your ticket
3. Check status:
   - ✅ Should be "Pending Verification" (if verification needed)
   - Or "New" (if not yet processed)

### Step 3: View Ticket Details

1. Click on the ticket
2. Go to: `/tickets/[ticket-id]`
3. **Look for:**
   - Blue banner at top
   - "Verification Required" message
   - "Verify via Email" button

### Step 4: Test Verification

1. Click "Verify via Email"
2. Modal opens
3. Check:
   - Email: `akashbalachandar.bmp@gmail.com`
   - Console: Code logged
4. Enter 6-digit code
5. Click "Verify"
6. **Expected:**
   - ✅ "Code verified successfully"
   - ✅ "Password reset executed"
   - ✅ Ticket status → "Solved"

---

## 🔍 Troubleshooting

### Banner Not Showing?

**Check:**

1. Does ticket have `verification_info`?

   ```sql
   SELECT verification_info FROM ticket_details WHERE id = [ticket-id];
   ```

2. Is it parsed correctly?

   - Check browser console for errors
   - Look for: "Error parsing verification_info"

3. Is ticket status correct?
   - Should be "Pending Verification" or "Processing"

### Verification Not Working?

**Check:**

1. User email matches ticket requester?
2. Verification code sent? (check email/console)
3. Code not expired? (10 minutes)
4. User_id correct? (`emp_1`)

### Password Not Resetting?

**Check:**

1. Code verified successfully?
2. API endpoint working? (`/api/verification/execute-password-reset`)
3. Check console logs for errors
4. Database updated? (check `users.password_hash`)

---

## ✅ Success Indicators

You'll know it's working when:

1. ✅ Ticket shows "Pending Verification" status
2. ✅ Blue verification banner appears
3. ✅ Modal opens when clicking "Verify via Email"
4. ✅ Code sent to email/console
5. ✅ Code verification succeeds
6. ✅ Password reset executes
7. ✅ Ticket status changes to "Solved"
8. ✅ New password sent via email

---

## 🎬 Demo Flow

**Perfect for hackathon:**

1. **Show ticket list** → Find "Pending Verification" ticket
2. **Click ticket** → Show verification banner
3. **Click "Verify via Email"** → Modal opens
4. **Show code** (from console or email)
5. **Enter code** → Watch it verify
6. **Show success** → Password reset complete!
7. **Show ticket** → Status = "Solved" ✅

---

## 📝 Quick Checklist

- [ ] Ticket created with password reset request
- [ ] Ticket status = "Pending Verification"
- [ ] Verification banner visible
- [ ] "Verify via Email" button works
- [ ] Modal opens
- [ ] Code sent (email/console)
- [ ] Code verification works
- [ ] Password reset executes
- [ ] Ticket status = "Solved"
- [ ] New password received in email

---

**Ready to test!** 🚀
