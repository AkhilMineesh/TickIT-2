# Quick Password Fix Guide

If you can't login, here are the fastest ways to fix it:

## Option 1: Use Password Reset Feature (Easiest)

1. **Go to:** `/reset-password` (or click "Forgot your password?" on login page)
2. **Enter your email address**
3. **Check your email** for a 6-digit verification code
4. **Enter the code** in the verification modal
5. **Check your email again** for the new password
6. **Login with the new password**

## Option 2: Fix Password via Script (For Admins)

If you have access to the terminal and environment variables:

```bash
cd TickIT
node src/scripts/fix-user-password.js "your-email@example.com" "YourNewPassword123"
```

This will:

- Find your user account
- Set a new password (as SHA-256 hash)
- Allow you to login immediately

**Requirements:**

- Must have `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`

## Option 3: Check Password Format in Database

If you have Supabase access:

1. **Go to Supabase Dashboard** → Table Editor → `users` table
2. **Find your user** by email
3. **Check `password_hash` field:**

   - Should be 64 characters (SHA-256 hash)
   - Should be lowercase hex (a-f0-9)
   - Example: `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`

4. **If password_hash is:**
   - **NULL or empty** → Use Option 1 or 2 to reset
   - **Plain text** → Use Option 2 to convert to hash
   - **Wrong format** → Use Option 2 to fix

## Option 4: Manual Database Update (Advanced)

If you have direct database access:

```sql
-- Hash your new password (replace 'YourNewPassword' with actual password)
-- Use an online SHA-256 tool or this SQL:

-- For PostgreSQL, you can use:
UPDATE users
SET password_hash = encode(digest('YourNewPassword', 'sha256'), 'hex')
WHERE email = 'your-email@example.com';
```

## Troubleshooting

### Still can't login after reset?

1. **Check browser console** (F12) for errors
2. **Verify email** is correct (case doesn't matter)
3. **Clear browser cache** and try again
4. **Check Supabase connection** - verify environment variables

### Password reset email not received?

1. **Check spam folder**
2. **Verify email address** in database
3. **Check email service** configuration
4. **Use Option 2** (script) instead

## Quick Test

After fixing password, test login:

1. Go to `/login`
2. Enter email and new password
3. Should redirect to your dashboard

If it still fails, check browser console (F12) for detailed error messages.
