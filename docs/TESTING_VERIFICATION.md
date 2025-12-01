# Testing Verification Modal

## 🧪 Quick Test Guide

### Option 1: Use the Test Page (Easiest)

1. **Navigate to test page:**

   ```
   http://localhost:3000/test-verification
   ```

2. **Update test user** (in `test-verification/page.jsx`):

   ```javascript
   const testUser = {
     user_id: "your-actual-user-id", // From your database
     email: "your-email@example.com", // Your real email
     phone_number: "+1234567890", // Your phone (optional)
     full_name: "Your Name",
   };
   ```

3. **Click "Start Verification"**

   - Modal should appear
   - Check console for code (or check email if email service works)

4. **Enter code:**

   - Type 6 digits manually
   - OR paste all 6 digits at once
   - Should auto-submit when complete

5. **Test error handling:**

   - Enter wrong code
   - Should show error and clear inputs

6. **Test resend:**
   - Wait for timer to expire (or manually set shorter time)
   - Click "Resend code"
   - New code should be sent

---

## 🔧 Manual API Testing

### Test 1: Send Verification Code

```bash
curl -X POST http://localhost:3000/api/verification/send \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "your-user-id",
    "action": "password_reset",
    "method": "email"
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "method": "email",
  "expiresAt": "2024-01-01T12:10:00.000Z",
  "message": "Verification code sent via email"
}
```

**Check Console:**

- Code should be logged (for testing)
- In production, code goes to email/SMS only

---

### Test 2: Verify Code

```bash
curl -X POST http://localhost:3000/api/verification/verify \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "your-user-id",
    "code": "123456",
    "action": "password_reset"
  }'
```

**Expected Response (Success):**

```json
{
  "success": true,
  "verified": true,
  "message": "Code verified successfully"
}
```

**Expected Response (Error):**

```json
{
  "success": false,
  "verified": false,
  "error": "Invalid verification code"
}
```

---

## 🎯 Step-by-Step Testing Checklist

### ✅ Basic Functionality

- [ ] Modal opens when `isOpen={true}`
- [ ] Modal closes when clicking X or backdrop
- [ ] Code input fields render (6 fields)
- [ ] Can type digits in each field
- [ ] Auto-advances to next field
- [ ] Timer shows countdown
- [ ] Masked email/phone displays correctly

### ✅ Code Entry

- [ ] Can type 6 digits manually
- [ ] Can paste 6 digits at once
- [ ] Auto-submits when 6 digits entered
- [ ] Backspace navigates to previous field
- [ ] Only accepts digits (rejects letters)

### ✅ Verification

- [ ] Correct code → Success animation
- [ ] Wrong code → Error message
- [ ] Error clears inputs and refocuses
- [ ] Loading state shows during verification
- [ ] Modal closes on success

### ✅ Timer & Resend

- [ ] Timer counts down correctly
- [ ] Timer turns red when < 1 minute
- [ ] Resend button disabled during countdown
- [ ] Resend button enabled after expiration
- [ ] Resend sends new code
- [ ] Resend resets timer

### ✅ Error Handling

- [ ] Invalid code shows error
- [ ] Network error handled gracefully
- [ ] Expired code shows appropriate message
- [ ] Error messages are clear and helpful

### ✅ UI/UX

- [ ] Animations are smooth
- [ ] Dark mode works (if applicable)
- [ ] Responsive on mobile
- [ ] Keyboard navigation works
- [ ] Focus management works correctly

---

## 🐛 Common Issues & Fixes

### Issue: Modal doesn't open

**Check:**

- Is `isOpen={true}`?
- Are there any console errors?
- Is Framer Motion installed?

**Fix:**

```jsx
// Make sure isOpen is actually true
const [showModal, setShowModal] = useState(true); // For testing
```

---

### Issue: Code not sending

**Check:**

- Is email service configured?
- Check console for errors
- Is user in database?

**Fix:**

- Check `verification.service.js` logs
- Verify email service is working
- For testing, code is logged to console

---

### Issue: Verification always fails

**Check:**

- Is code stored correctly?
- Is code expired?
- Are you using correct user_id?

**Fix:**

- Check database/console for stored code
- Make sure code isn't expired
- Verify user_id matches

---

### Issue: Timer not working

**Check:**

- Is `expiresIn` prop set?
- Are there console errors?

**Fix:**

```jsx
// Make sure expiresIn is in seconds
expiresIn={600} // 10 minutes = 600 seconds
```

---

## 🧪 Testing with Real Email

### Setup Email Service

1. **Check if email service exists:**

   ```bash
   # Look for email service in your codebase
   grep -r "sendEmail\|nodemailer\|sendgrid" src/
   ```

2. **Update `verification.service.js`:**

   ```javascript
   // In sendEmailVerification method
   // Replace TODO with actual email sending
   await yourEmailService.send({
     to: email,
     subject: emailSubject,
     html: emailBody,
   });
   ```

3. **Test:**
   - Send verification code
   - Check your email inbox
   - Enter code from email

---

## 🧪 Testing with SMS

### Setup SMS Service

1. **Check if SMS service exists:**

   ```bash
   # You already have fast2sms.service.js
   ```

2. **Test SMS:**

   ```javascript
   // In verification.service.js
   // SMS should work if fast2sms is configured
   const result = await fast2smsService.sendSMS(phoneNumber, message);
   ```

3. **Test:**
   - Use method: "sms"
   - Check phone for SMS
   - Enter code from SMS

---

## 📊 Testing Scenarios

### Scenario 1: Happy Path

1. User requests password reset
2. Verification code sent
3. User enters correct code
4. Code verified
5. Password reset executes
6. ✅ Success!

---

### Scenario 2: Wrong Code

1. User requests password reset
2. Verification code sent
3. User enters wrong code
4. Error message shown
5. Inputs cleared
6. User can try again
7. ✅ Error handling works!

---

### Scenario 3: Expired Code

1. User requests password reset
2. Verification code sent
3. User waits 10+ minutes
4. Timer shows 0:00
5. User enters code
6. Error: "Code expired"
7. User clicks "Resend"
8. New code sent
9. ✅ Resend works!

---

### Scenario 4: Paste Code

1. User requests password reset
2. Verification code sent
3. User copies code from email
4. User pastes in modal
5. Code auto-fills all 6 fields
6. Auto-submits
7. ✅ Paste works!

---

## 🎬 Demo Testing

### For Hackathon Demo:

1. **Prepare test data:**

   - Have a test user ready
   - Have test email ready
   - Know the code (check console)

2. **Practice flow:**

   - Click "Start Verification"
   - Show modal appearing
   - Enter code (or paste)
   - Show success animation
   - Show ticket auto-resolved

3. **Prepare backup:**
   - If email doesn't work, show code from console
   - Explain: "In production, code goes to email"
   - Show the beautiful UI regardless

---

## 🔍 Debug Mode

### Enable Console Logging

The verification service already logs to console:

- `📝 Verification code stored`
- `✅ SMS verification code sent`
- `✅ Email verification code sent`
- `🔍 Verifying code`

### Check Logs:

```javascript
// In browser console, you'll see:
// 📝 Verification code stored for user test123
//    Code: 123456, Expires: 2024-01-01T12:10:00.000Z
```

---

## ✅ Quick Test Script

```javascript
// Run in browser console on test page:

// 1. Test modal opens
setShowModal(true);

// 2. Test code entry
// Just type in the inputs

// 3. Test verification
fetch("/api/verification/verify", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    user_id: "test123",
    code: "123456",
    action: "password_reset",
  }),
})
  .then((r) => r.json())
  .then(console.log);
```

---

## 🚀 Ready to Test!

1. Go to `/test-verification`
2. Update test user data
3. Click "Start Verification"
4. Check console for code
5. Enter code in modal
6. ✅ It works!

**If something doesn't work, check the console for errors!**
