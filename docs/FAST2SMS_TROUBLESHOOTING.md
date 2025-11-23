# Fast2SMS Troubleshooting Guide

## Common Errors and Solutions

### ❌ "Invalid Authentication, Check Authorization Key"

This error means your API key is not being accepted. Here's how to fix it:

#### 1. Verify API Key Format

- **Check for extra spaces**: Make sure there are no spaces before or after the API key
- **Check for quotes**: Don't include quotes in the `.env` file
- **Full key**: Make sure you copied the entire API key

**Correct format in `.env`:**

```env
FAST2SMS_API_KEY=ABCD1234EFGH5678IJKL9012MNOP3456QRST7890
```

**Wrong formats:**

```env
# ❌ Don't include quotes
FAST2SMS_API_KEY="ABCD1234EFGH5678IJKL9012MNOP3456QRST7890"

# ❌ Don't include spaces
FAST2SMS_API_KEY= ABCD1234EFGH5678IJKL9012MNOP3456QRST7890

# ❌ Don't truncate the key
FAST2SMS_API_KEY=ABCD1234EFGH5678
```

#### 2. Verify API Key in Fast2SMS Dashboard

1. Go to [Fast2SMS Dashboard](https://www.fast2sms.com/dashboard)
2. Navigate to **API Keys** section
3. Check if your API key is:
   - **Active** (not disabled)
   - **Valid** (not expired)
   - **Correct** (matches what's in your `.env`)

#### 3. Regenerate API Key (if needed)

If you're not sure about your API key:

1. Go to Fast2SMS Dashboard → API Keys
2. Click **Generate New Key** or **Regenerate**
3. Copy the new key
4. Update your `.env` file
5. Restart your application

#### 4. Check Account Status

- **Verify account is active**: Make sure your Fast2SMS account is not suspended
- **Check balance**: Ensure you have sufficient balance (even for testing)
- **Verify email**: Make sure your account email is verified

#### 5. Test API Key Directly

You can test your API key using curl:

```bash
curl -X POST https://www.fast2sms.com/dev/bulkV2 \
  -H "authorization: YOUR_API_KEY_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Test message",
    "numbers": "9876543210",
    "route": "q"
  }'
```

Replace `YOUR_API_KEY_HERE` with your actual API key.

#### 6. Check Environment Variable Loading

Verify the API key is being loaded correctly:

```bash
# Check if env variable is loaded
node -e "require('dotenv').config(); console.log('API Key:', process.env.FAST2SMS_API_KEY ? 'Found (' + process.env.FAST2SMS_API_KEY.length + ' chars)' : 'NOT FOUND');"
```

#### 7. Common Issues

**Issue**: API key works in dashboard but not in code

- **Solution**: Make sure you're using the correct API key (not the dashboard access token)

**Issue**: API key was working but stopped

- **Solution**: Check if the key was regenerated or expired. Generate a new one.

**Issue**: Getting 412 status code

- **Solution**: This means authentication failed. Double-check your API key format and validity.

### ❌ "Invalid phone number format"

- Phone number must be exactly **10 digits**
- Remove country code (+91)
- Remove spaces and special characters
- Example: `9876543210` ✅ (not `+919876543210` or `98 7654 3210`)

### ❌ "No phone number found"

- User doesn't have `phone_number` in database
- Run: `UPDATE users SET phone_number = '9876543210' WHERE email = 'user@example.com';`

### ❌ "Failed to send SMS" (other errors)

1. **Check Fast2SMS account balance**

   - Go to Dashboard → Wallet
   - Add balance if needed

2. **Check API rate limits**

   - Fast2SMS may have rate limits
   - Wait a few minutes and try again

3. **Check Fast2SMS service status**

   - Visit Fast2SMS status page
   - Check for maintenance or outages

4. **Verify phone number is valid**
   - Make sure the phone number is active
   - Test with a known working number first

## Debugging Steps

### Step 1: Verify API Key is Loaded

```bash
cd TickIT
node -e "require('dotenv').config({path:'.env'}); console.log('API Key loaded:', !!process.env.FAST2SMS_API_KEY);"
```

### Step 2: Test with Test Script

```bash
node src/scripts/test-fast2sms.js 9876543210 "Test message"
```

### Step 3: Check Logs

Look for these messages in your console:

- `✅ Fast2SMS API key found` - API key is loaded
- `❌ Fast2SMS not configured` - API key missing
- `❌ Fast2SMS API error: ...` - API returned an error

### Step 4: Verify in Fast2SMS Dashboard

1. Check **API Usage** section for recent requests
2. Check if requests are being logged
3. Check error messages in dashboard

## Still Not Working?

1. **Contact Fast2SMS Support**: support@fast2sms.com
2. **Check Fast2SMS Documentation**: https://www.fast2sms.com/dev/quick
3. **Verify API endpoint**: Make sure you're using the correct API URL
4. **Check network/firewall**: Ensure your server can reach Fast2SMS API

## Quick Checklist

- [ ] API key is in `.env` file (no quotes, no spaces)
- [ ] API key is active in Fast2SMS dashboard
- [ ] Account has sufficient balance
- [ ] Phone numbers are 10 digits (no country code)
- [ ] Environment variables are loaded correctly
- [ ] Fast2SMS service is operational
