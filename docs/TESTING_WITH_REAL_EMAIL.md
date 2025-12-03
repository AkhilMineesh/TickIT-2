# Testing Verification with Real Email

## 🎯 Quick Setup for Real Email Testing

### Step 1: Update Test User

In `test-verification/page.jsx`, update the test user:

```javascript
const exampleUser = {
  user_id: "your-user-id", // Get from your users table
  email: "akashbalachandar.bmp@gmail.com", // Your email
  phone_number: "+1234567890", // Optional
  full_name: "Akash Balachandar",
};
```

### Step 2: Check Gmail Configuration

The system uses Gmail API to send emails. Make sure you have:

```env
GMAIL_CLIENT_ID=your-client-id
GMAIL_CLIENT_SECRET=your-client-secret
GMAIL_REFRESH_TOKEN=your-refresh-token
```

### Step 3: Get Your User ID from Database

1. **Check your users table:**
   ```sql
   SELECT user_id, email, full_name FROM users 
   WHERE email = 'akashbalachandar.bmp@gmail.com';
   ```

2. **Or use the test page:**
   - The test page will try to find the user by email
   - If user not found, it will show an error

### Step 4: Test!

1. Go to `/test-verification`
2. Click "Start Verification"
3. Check your email: `akashbalachandar.bmp@gmail.com`
4. Enter the code from email
5. ✅ Success!

---

## 🔧 Alternative: Use API Directly

If the test page doesn't work, test via API:

### Send Verification Code:

```bash
curl -X POST http://localhost:3000/api/verification/send \
  -H "Content-Type: application/json" \
  -d '{
    "email": "akashbalachandar.bmp@gmail.com",
    "action": "password_reset",
    "method": "email"
  }'
```

**Check:**
- Console logs for the code
- Your email inbox
- Spam folder (just in case)

### Verify Code:

```bash
curl -X POST http://localhost:3000/api/verification/verify \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "your-user-id",
    "code": "123456",
    "action": "password_reset"
  }'
```

---

## 📧 Email Service Status

### If Gmail is Configured:
- ✅ Email will be sent via Gmail API
- ✅ Check your inbox
- ✅ Code will be in the email

### If Gmail is NOT Configured:
- ⚠️ Email won't be sent
- ✅ Code will be logged to console
- 💡 You can still test the modal UI

---

## 🐛 Troubleshooting

### Email Not Arriving?

1. **Check Gmail OAuth:**
   ```bash
   # Check if these are set:
   echo $GMAIL_CLIENT_ID
   echo $GMAIL_CLIENT_SECRET
   echo $GMAIL_REFRESH_TOKEN
   ```

2. **Check Console Logs:**
   - Look for: `✅ Email verification code sent`
   - Or: `⚠️ Email service error`

3. **Check Spam Folder:**
   - Sometimes emails go to spam

4. **Use Console Code:**
   - Code is always logged to console
   - Use that for testing if email doesn't work

### User Not Found?

1. **Create user in database:**
   ```sql
   INSERT INTO users (user_id, email, full_name, password_hash)
   VALUES ('test123', 'akashbalachandar.bmp@gmail.com', 'Akash Balachandar', 'test');
   ```

2. **Or use existing user:**
   - Find your user_id from database
   - Update test page with correct user_id

---

## ✅ Quick Test Checklist

- [ ] Updated email in test page
- [ ] Updated user_id (if you have one)
- [ ] Gmail OAuth configured (optional)
- [ ] Clicked "Start Verification"
- [ ] Checked email inbox
- [ ] Checked console for code (backup)
- [ ] Entered code in modal
- [ ] ✅ Verified successfully!

---

## 🎬 For Hackathon Demo

**If email works:**
- Show email arriving in inbox
- Enter code from email
- Show success!

**If email doesn't work:**
- Show code in console
- Explain: "In production, this goes to email"
- Still show the beautiful UI
- Enter code from console
- Show success!

**Either way, the demo looks great!** 🎉

