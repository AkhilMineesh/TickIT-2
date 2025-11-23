# Fast2SMS Integration Setup Guide

This guide explains how to set up Fast2SMS for sending SMS alerts for SLA breaches and warnings.

## Overview

Fast2SMS is integrated with the SLA alert system to send SMS notifications when:

- **Warning Alert**: 20% of SLA time remaining
- **Critical Alert**: 10% of SLA time remaining
- **Breach Alert**: SLA deadline has passed

## Prerequisites

1. **Fast2SMS Account**: Sign up at [https://www.fast2sms.com](https://www.fast2sms.com)
2. **API Key**: Get your API key from the Fast2SMS dashboard
3. **Phone Numbers**: Users must have phone numbers in the database

## Setup Steps

### Step 1: Get Fast2SMS API Key

#### Option A: If you already have an account

1. Go to [Fast2SMS Dashboard](https://www.fast2sms.com/dashboard)
2. Log in with your credentials
3. Navigate to **API Keys** section (usually in the left sidebar or under Settings)
4. Copy your existing API key, or click **Generate New Key** if needed
5. Save the API key securely (you won't be able to see it again after closing the page)

#### Option B: Create a new account

1. **Sign Up**:

   - Go to [Fast2SMS Sign Up](https://www.fast2sms.com/signup)
   - Fill in your details:
     - Name
     - Email
     - Phone number
     - Password
   - Complete email verification

2. **Login**:

   - Go to [Fast2SMS Login](https://www.fast2sms.com/login)
   - Enter your email and password

3. **Get API Key**:

   - After logging in, go to **Dashboard**
   - Navigate to **API Keys** section
   - You'll see your API key (or click **Generate New Key**)
   - **Important**: Copy and save it immediately - you won't see it again!

4. **Add Balance** (Required to send SMS):
   - Go to **Wallet** or **Recharge** section
   - Add money to your account (minimum amount varies)
   - Fast2SMS charges per SMS sent (check pricing on their website)

#### API Key Location

The API key is typically found in one of these locations:

- **Dashboard** → **API Keys** tab
- **Settings** → **API Configuration**
- **Developer** → **API Keys**

#### What the API Key looks like

- Usually a long alphanumeric string
- Example format: `ABCD1234EFGH5678IJKL9012MNOP3456QRST7890`
- Keep it secret - don't share it publicly!

### Step 2: Add API Key to Environment Variables

Add the following to your `.env` file:

```env
FAST2SMS_API_KEY=your_api_key_here
ENABLE_SMS_ALERTS=false  # Set to "true" to enable SMS alerts (default: disabled/false)
ENABLE_WHATSAPP_ALERTS=false  # Optional: Enable WhatsApp alerts (set to "true" to enable)
```

**Important**:

- **SMS alerts are DISABLED by default** - Set `ENABLE_SMS_ALERTS=true` to enable
- This prevents accidental SMS charges during development/testing
- To disable: Remove the line or set `ENABLE_SMS_ALERTS=false`

For production (Vercel), add it to your environment variables in the Vercel dashboard.

**Note**: WhatsApp alerts require the same Fast2SMS API key. Make sure WhatsApp Business API is enabled in your Fast2SMS account.

### Step 3: Run Database Migration

Run the migration to add phone number column to users table:

```sql
-- File: supabase-migrations/012_add_phone_to_users.sql
```

Or run it manually in Supabase SQL editor:

```sql
ALTER TABLE users ADD COLUMN phone_number VARCHAR(20);
CREATE INDEX IF NOT EXISTS idx_users_phone_number ON users(phone_number) WHERE phone_number IS NOT NULL;
```

### Step 4: Add Phone Numbers to Users

Update user records with their phone numbers (10 digits, without country code):

```sql
-- Example: Update a user's phone number
UPDATE users
SET phone_number = '9876543210'
WHERE email = 'user@example.com';
```

**Important**: Phone numbers should be:

- 10 digits (for Indian numbers)
- Without country code (+91)
- Example: `9876543210` (not `+919876543210`)

### Step 5: Configure Admin Phone Numbers (Optional)

For admin alerts (when no user is assigned), add admin phone numbers to `.env`:

```env
ADMIN_PHONE_NUMBERS=9876543210,9876543211
```

Multiple numbers should be comma-separated.

## How It Works

### Alert Flow

1. **SLA Engine** detects warning/critical/breach
2. **Alert is created** in `sla_alerts` table
3. **SMS is sent** to:
   - Assigned user's phone number (if ticket is assigned)
   - Admin phone number (if no user assigned or for admin alerts)

### SMS Message Format

```
🚨 SLA BREACHED - Response SLA
Ticket: VPN Authentication Failure...
Response SLA breached! Deadline was...
```

Or for warnings:

```
⚠️ SLA WARNING - Response SLA
Ticket: VPN Authentication Failure...
Response SLA warning: 1 minutes remaining
```

## Testing

### Test SMS Service

Use the test script to verify Fast2SMS integration:

```bash
node src/scripts/test-fast2sms.js <phone_number> "Test message"
```

Example:

```bash
node src/scripts/test-fast2sms.js 9876543210 "Test SMS from TickIT"
```

### Test SLA Alert SMS

1. Create a test ticket with short SLA (2 minutes)
2. Wait for warning/critical/breach alert
3. Check if SMS is sent to user's phone number

## API Details

### Fast2SMS API

- **Endpoint**: `https://www.fast2sms.com/dev/bulkV2`
- **Method**: POST
- **Route**: `q` (Quick Transactional) - for SLA alerts
- **Message Limit**: 1000 characters
- **Phone Format**: 10 digits (Indian numbers)

### Service Methods

```javascript
import { fast2smsService } from "@/services/fast2sms.service";

// Send single SMS
await fast2smsService.sendSMS("9876543210", "Your message here");

// Send bulk SMS
await fast2smsService.sendBulkSMS(["9876543210", "9876543211"], "Bulk message");

// Check if configured
if (fast2smsService.isConfigured()) {
  // Send SMS
}
```

## Troubleshooting

### SMS Not Sending?

1. **Check API Key**: Verify `FAST2SMS_API_KEY` is set correctly
2. **Check Phone Number**: Ensure phone number is 10 digits, no country code
3. **Check User Phone**: Verify user has `phone_number` in database
4. **Check Logs**: Look for Fast2SMS error messages in console
5. **Check Fast2SMS Dashboard**: Verify API key is active and has balance

### Common Errors

**"API key not configured"**

- Add `FAST2SMS_API_KEY` to `.env` file

**"Invalid phone number format"**

- Phone number must be exactly 10 digits
- Remove country code (+91)
- Remove spaces and special characters

**"No phone number found"**

- User doesn't have `phone_number` in database
- Update user record with phone number

**"Failed to send SMS"**

- Check Fast2SMS account balance
- Verify API key is valid
- Check Fast2SMS service status

## Cost Considerations

- Fast2SMS charges per SMS sent
- Check pricing at [Fast2SMS Pricing](https://www.fast2sms.com/pricing)
- Monitor usage in Fast2SMS dashboard
- Consider rate limiting for high-volume alerts

## Security

- **Never commit API key** to version control
- Store API key in environment variables only
- Use service role key for database access
- Validate phone numbers before sending

## Future Enhancements

- [ ] Support for international phone numbers
- [ ] SMS templates for different alert types
- [ ] Delivery status tracking
- [ ] SMS opt-in/opt-out preferences
- [ ] Rate limiting and throttling
- [ ] SMS analytics and reporting
