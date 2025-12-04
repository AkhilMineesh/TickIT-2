# Login Troubleshooting Guide

If you're getting "Invalid email or password" even with correct credentials, follow these steps:

## Quick Fixes

### 1. Check Browser Console

Open browser console (F12) and look for:

- Error messages from Supabase
- Password comparison logs
- User fetch errors

### 2. Verify Password Format in Database

The login system supports two password formats:

- **SHA-256 Hash** (64 hex characters): `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`
- **Plain Text**: `yourpassword`

**Check your password format:**

```sql
SELECT
  user_id,
  email,
  LENGTH(password_hash) as hash_length,
  LEFT(password_hash, 20) as hash_preview,
  CASE
    WHEN LENGTH(password_hash) = 64 AND password_hash ~ '^[a-f0-9]+$' THEN 'SHA-256 Hash'
    ELSE 'Plain Text'
  END as password_type
FROM users
WHERE email = 'your-email@example.com';
```

### 3. Reset Password

If password format is wrong, reset it:

**Option A: Using Password Reset Feature**

1. Click "Forgot your password?" on login page
2. Follow the reset process

**Option B: Manual Reset (Admin)**

```sql
-- For SHA-256 hash (recommended):
UPDATE users
SET password_hash = encode(digest('yournewpassword', 'sha256'), 'hex')
WHERE email = 'your-email@example.com';

-- For plain text (not recommended):
UPDATE users
SET password_hash = 'yournewpassword'
WHERE email = 'your-email@example.com';
```

### 4. Check Email Format

The login normalizes email to lowercase. Make sure:

- Email is correct (case doesn't matter)
- No extra spaces
- Valid email format

### 5. Verify User Exists

```sql
SELECT
  user_id,
  email,
  role,
  password_hash IS NOT NULL as has_password
FROM users
WHERE LOWER(email) = LOWER('your-email@example.com');
```

### 6. Check Supabase Configuration

Verify environment variables in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

### 7. Common Issues

**Issue: Password hash is wrong format**

- **Solution**: Reset password using the reset feature

**Issue: Email not found**

- **Solution**: Check email spelling, verify user exists in database

**Issue: Supabase connection error**

- **Solution**: Check network, verify Supabase URL and keys

**Issue: RLS blocking query**

- **Solution**: Ensure users table doesn't have RLS enabled for SELECT (login needs to work without auth)

## Debug Steps

1. **Open browser console** (F12)
2. **Try to login**
3. **Check console logs** for:

   - "Submitting login for: [email]"
   - "Supabase response: ..."
   - "User found: ..."
   - "Password mismatch: ..."

4. **Share logs** with support if issue persists

## Password Reset

If you can't login:

1. Go to `/reset-password`
2. Enter your email
3. Check email for verification code
4. Enter code and set new password
5. Try logging in again

## Still Not Working?

1. Check Supabase dashboard → Table Editor → `users` table
2. Verify your user exists
3. Check `password_hash` field is not NULL
4. Try resetting password
5. Check browser console for detailed error messages
