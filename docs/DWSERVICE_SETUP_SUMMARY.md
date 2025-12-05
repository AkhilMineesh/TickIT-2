# DWService Setup - Complete Summary

## ✅ What's Been Set Up

1. **Integration Code:**

   - ✅ Service layer (`src/services/dwservice.service.js`)
   - ✅ API endpoint (`src/app/api/remote-support/generate/route.js`)
   - ✅ UI component (`src/components/tickets/RemoteSupportModal.jsx`)
   - ✅ Button added to ticket details

2. **Documentation:**
   - ✅ Setup guide (`docs/DWSERVICE_SETUP.md`)
   - ✅ Quick start guide (`docs/DWSERVICE_QUICK_START.md`)
   - ✅ Test script (`src/scripts/test-remote-support.js`)

## 🚀 Quick Setup (4 Steps)

### Step 1: Create DWService Account

1. Go to **https://www.dwservice.net**
2. Click **"Sign Up"** or **"Register"**
3. Enter your email and create a password
4. Log in to verify your account works

### Step 1.5: Create Agents in DWService Dashboard

1. In your DWService dashboard, go to **"Agents"** section
2. Click **"Create New Agent"** or **"Add Agent"**
3. Give it a name (e.g., "Ticket-12345")
4. **Copy the installation code** that is generated
5. You'll need this code to assign it to tickets in TickIT

---

### Step 2: Add Environment Variables

**Option A: Create `.env.local` file** (if it doesn't exist)

Create a file named `.env.local` in your `TickIT` directory with:

```env
# DWService Remote Desktop Support
DWSERVICE_ENABLED=true
DWSERVICE_SERVER_URL=https://www.dwservice.net

# Your existing environment variables (add below)
# NEXT_PUBLIC_SUPABASE_URL=your_url
# NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
# ... etc
```

**Option B: Add to existing `.env.local`**

If you already have `.env.local`, just add these two lines:

```env
DWSERVICE_ENABLED=true
DWSERVICE_SERVER_URL=https://www.dwservice.net
```

**For Windows (PowerShell):**

```powershell
cd TickIT
Add-Content .env.local "`n# DWService Remote Desktop Support`nDWSERVICE_ENABLED=true`nDWSERVICE_SERVER_URL=https://www.dwservice.net"
```

**For Windows (CMD):**

```cmd
cd TickIT
echo. >> .env.local
echo # DWService Remote Desktop Support >> .env.local
echo DWSERVICE_ENABLED=true >> .env.local
echo DWSERVICE_SERVER_URL=https://www.dwservice.net >> .env.local
```

---

### Step 3: Test the Integration

**Option A: Run Test Script**

```bash
cd TickIT
node src/scripts/test-remote-support.js
```

**Option B: Manual UI Test**

1. Start your dev server: `npm run dev`
2. Log in as support employee or admin
3. Open any unresolved ticket
4. Look for **"Remote Support"** button in the footer
5. Click it and generate a test link

---

## 🧪 Testing Checklist

- [ ] DWService account created and logged in
- [ ] Environment variables added to `.env.local`
- [ ] Development server restarted (to load new env vars)
- [ ] Can see "Remote Support" button in ticket details
- [ ] Can generate a remote support link
- [ ] Link opens DWService access page
- [ ] Session appears in ticket conversations

---

## 📋 How to Use

### For Support Staff:

1. **Create an agent in DWService dashboard:**

   - Log in to DWService
   - Create a new agent
   - Copy the installation code

2. **Assign code to ticket:**

   - Open a ticket that requires remote assistance
   - Click **"Remote Support"** button (blue button in ticket footer)
   - Enter the installation code from DWService
   - Optionally enter an agent name
   - Click "Assign Code"

3. **Share instructions with requester:**

   - Copy the installation code
   - Share download links (Windows/Mac/Linux)
   - Provide installation instructions

4. **Connect to device:**
   - Wait for device to appear as "Available" in DWService dashboard
   - Go to DWService dashboard
   - Click "Connect" on the device
   - Session will be logged in ticket history

### For End Users (Requesters):

1. **Receive installation code** from support staff
2. **Download DWAgent** for your operating system:
   - Official Download Page: https://www.dwservice.net/en/download.html
     (Select your operating system: Windows, Mac, or Linux)
3. **Install DWAgent** on your device
4. **During installation**, select "Enter installation code"
5. **Enter the code** provided by support staff
6. **Complete installation** - your device will appear in support dashboard
7. **Support staff can now connect** to assist you remotely

---

## 🔧 Troubleshooting

### Button Not Showing?

1. ✅ Check you're logged in as **support employee** or **admin**
2. ✅ Verify ticket is **not resolved/closed**
3. ✅ Check `DWSERVICE_ENABLED=true` in `.env.local`
4. ✅ **Restart dev server** after adding env vars

### Link Generation Fails?

1. ✅ Check browser console (F12) for errors
2. ✅ Verify API endpoint: `/api/remote-support/generate`
3. ✅ Check server terminal for error messages
4. ✅ Ensure environment variables are loaded

### DWService Page Won't Load?

1. ✅ Check internet connection
2. ✅ Verify `DWSERVICE_SERVER_URL` is correct
3. ✅ Try opening https://www.dwservice.net directly
4. ✅ Check firewall settings

---

## 📚 Documentation Files

- **Quick Start:** `docs/DWSERVICE_QUICK_START.md`
- **Full Setup Guide:** `docs/DWSERVICE_SETUP.md`
- **Test Script:** `src/scripts/test-remote-support.js`

---

## 🎯 Next Steps After Setup

1. **Train your support team** on using remote support
2. **Test with a real ticket** to verify end-to-end flow
3. **Monitor session logs** in ticket conversations
4. **Gather feedback** from support staff and users

---

## 💡 Pro Tips

- **Links expire after 24 hours** - generate new ones if needed
- **One-time use** - each link can only be used once
- **All sessions are logged** - check ticket conversations
- **Permission required** - users must explicitly grant access
- **Works with both GLPI and SAP tickets**

---

## 🆘 Need Help?

- **DWService Docs:** https://dwservice.net/docs
- **DWService Community:** https://dwservice.net/community
- **Check ticket conversations** for session logs
- **Review server logs** for detailed error messages

---

**You're all set!** 🎉 Start using remote support in your tickets now.
