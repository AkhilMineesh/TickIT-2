# Quick Password Fix - Bypass Reset Page

Since the reset-password page is hanging, use this script to fix your password directly:

## Quick Fix Script

**Run from the `TickIT` directory:**

```bash
node src/scripts/fix-user-password.js "your-email@example.com" "YourNewPassword123"
```

**Example:**

```bash
node src/scripts/fix-user-password.js "admin@company.com" "MySecurePass123"
```

## What It Does

1. ✅ Finds your user account by email
2. ✅ Sets a new password (as SHA-256 hash - correct format)
3. ✅ Updates the database immediately
4. ✅ No email verification needed
5. ✅ You can login right away

## Steps

1. **Open terminal** in the `TickIT` directory
2. **Run the command** with your email and desired password
3. **Login** with your new password

## Requirements

- Must have `.env.local` with:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`

## Troubleshooting

**If script fails:**

- Check environment variables are set
- Verify you're in the `TickIT` directory
- Make sure Node.js is installed

**After running script:**

- Go to `/login`
- Enter your email and new password
- Should login successfully
