# DWService Quick Start Guide

This guide will help you set up DWService remote desktop support in TickIT step by step.

## Step 1: Set Up DWService Account (Public Service)

### For Support Staff (Technicians)

1. **Visit DWService Website:**

   - Go to https://www.dwservice.net
   - Click "Sign Up" or "Register"

2. **Create Account:**

   - Enter your email address
   - Choose a password
   - Complete the registration

3. **Log In:**

   - After registration, log in to your account
   - You'll see the DWService dashboard

4. **Note Your Account Details:**
   - You don't need to share credentials with TickIT
   - The public service works automatically with generated links

**That's it!** The public DWService service doesn't require API keys or special configuration.

---

## Step 2: Configure Environment Variables

### Local Development (.env.local)

1. **Navigate to your TickIT directory:**

   ```bash
   cd TickIT
   ```

2. **Create or edit `.env.local` file:**

   ```bash
   # If file doesn't exist, create it
   touch .env.local
   ```

3. **Add DWService configuration:**

   ```env
   # DWService Remote Desktop Support
   DWSERVICE_ENABLED=true
   DWSERVICE_SERVER_URL=https://www.dwservice.net
   ```

4. **Save the file**

### Production (Vercel)

1. **Go to Vercel Dashboard:**

   - Navigate to your project
   - Go to **Settings** → **Environment Variables**

2. **Add the following variables:**

   - `DWSERVICE_ENABLED` = `true`
   - `DWSERVICE_SERVER_URL` = `https://www.dwservice.net`

3. **Redeploy your application** (if needed)

---

## Step 3: Test the Integration

### Option A: Manual Testing (Recommended)

1. **Start your development server:**

   ```bash
   npm run dev
   ```

2. **Log in as Support Staff:**

   - Use a support employee or admin account
   - Navigate to a ticket that needs remote support

3. **Test Remote Support Button:**

   - Open a ticket (must be unresolved)
   - Look for the **"Remote Support"** button in the footer
   - Click it to open the modal

4. **Generate a Link:**

   - Enter the requester's email address
   - Click "Generate Link"
   - Copy the generated link

5. **Test the Link:**
   - Open the link in a new browser tab
   - You should see the DWService access page
   - Click "Allow" to grant permission (this simulates the user)

### Option B: Automated Testing

Run the test script:

```bash
node src/scripts/test-remote-support.js
```

---

## Step 4: Verify Everything Works

### Checklist

- [ ] DWService account created and logged in
- [ ] Environment variables added to `.env.local`
- [ ] Development server running (`npm run dev`)
- [ ] Can see "Remote Support" button in ticket details
- [ ] Can generate a remote support link
- [ ] Link opens DWService access page
- [ ] Session is logged in ticket conversations

---

## Troubleshooting

### Button Not Showing

**Problem:** "Remote Support" button doesn't appear

**Solutions:**

1. Check you're logged in as support employee or admin
2. Verify ticket is not resolved/closed
3. Check `DWSERVICE_ENABLED=true` in environment variables
4. Restart development server after adding env vars

### Link Generation Fails

**Problem:** Error when generating link

**Solutions:**

1. Check browser console for errors
2. Verify API endpoint is accessible: `/api/remote-support/generate`
3. Check server logs for detailed error messages
4. Verify environment variables are loaded correctly

### DWService Page Not Loading

**Problem:** Generated link doesn't open DWService

**Solutions:**

1. Check internet connection
2. Verify `DWSERVICE_SERVER_URL` is correct
3. Try opening https://www.dwservice.net directly
4. Check if firewall is blocking the connection

---

## Next Steps

Once everything is working:

1. **Train Support Staff:**

   - Show them how to use the Remote Support button
   - Explain the process to requesters
   - Document common issues

2. **Monitor Usage:**

   - Check ticket conversations for remote support sessions
   - Review session logs
   - Gather feedback from support staff

3. **Optional Enhancements:**
   - Set up email notifications when link is generated
   - Add SMS notifications for remote support requests
   - Integrate with self-hosted DWService for better control

---

## Support

- **DWService Documentation:** https://dwservice.net/docs
- **DWService Community:** https://dwservice.net/community
- **TickIT Issues:** Check ticket conversations for session logs
