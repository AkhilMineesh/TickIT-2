# Quick Start: Mini-Agent Setup

## ✅ Step 1: Database Migrations (COMPLETED)

You've already run:

- `027_create_agent_tasks.sql` ✅
- `028_add_user_confirmation_to_agent_tasks.sql` ✅

---

## 🚀 Step 2: Deploy Agent to Windows Machine

### Quick Test Setup

1. **On a Windows machine, open Command Prompt or PowerShell**

2. **Navigate to the agent folder:**

   ```cmd
   cd C:\HackOps\TickIT\agent
   ```

3. **Set your device ID and server URL:**

   ```cmd
   set TICKIT_DEVICE_ID=MY-PC-NAME
   set TICKIT_SERVER_URL=http://localhost:3000
   ```

   **OR if your TickIT is deployed:**

   ```cmd
   set TICKIT_DEVICE_ID=MY-PC-NAME
   set TICKIT_SERVER_URL=https://your-tickit-app.vercel.app
   ```

4. **Run the agent:**

   ```cmd
   node tickit-agent.js
   ```

5. **You should see:**
   ```
   [timestamp] [INFO] TickIT Agent starting...
   [timestamp] [INFO] Device ID: MY-PC-NAME
   [timestamp] [INFO] Server URL: http://localhost:3000
   [timestamp] [INFO] Platform: win32 x64
   ```

**Keep this window open!** The agent needs to keep running.

---

## 🧪 Step 3: Test the System

### Test 1: Verify Device Registration

1. **Start your TickIT server** (if not already running):

   ```cmd
   cd C:\HackOps\TickIT
   npm run dev
   ```

2. **Open TickIT in browser:**

   - Go to `http://localhost:3000`
   - Login as support/admin user

3. **Open any ticket** (or create a test ticket)

4. **Click "Run Agent Task" button** (purple button with terminal icon)

5. **Check device dropdown:**
   - Your device should appear in the list
   - If not, wait 5-10 seconds and refresh

### Test 2: Run a Simple Command

1. **In the "Run Agent Task" modal:**

   - Select your device from dropdown (or type device ID)
   - Click "Flush DNS Cache" button (or any common fix)
   - Review the confirmation dialog
   - Click "Confirm & Execute"

2. **On the Windows machine:**

   - A Windows message box will appear asking for permission
   - Click "Yes" to approve
   - Watch the agent console for execution logs

3. **Back in TickIT UI:**
   - Watch status change: `pending` → `awaiting_confirmation` → `running` → `completed`
   - View the command output in the modal

### Test 3: Custom Command

1. **In "Run Agent Task" modal:**

   - Enter device ID
   - Select "PowerShell" from dropdown
   - Enter command: `Get-Date | Out-String`
   - Click "Run Task"

2. **Approve on Windows machine** (if confirmation enabled)

3. **Check output** - should show current date/time

---

## 📋 Step 4: Production Setup (Optional)

### Run Agent as Windows Service

1. **Install PM2:**

   ```cmd
   npm install -g pm2
   ```

2. **Start agent as service:**

   ```cmd
   cd C:\HackOps\TickIT\agent
   pm2 start tickit-agent.js --name tickit-agent -- --device-id MY-PC-NAME --server-url http://your-server.com
   pm2 save
   pm2 startup
   ```

3. **Check status:**
   ```cmd
   pm2 status
   pm2 logs tickit-agent
   ```

---

## 🎯 Step 5: Use in Real Tickets

### For Support Staff:

1. **When a ticket comes in:**

   - Open the ticket
   - Click "Run Agent Task" button
   - Select user's device (or ask for device ID)
   - Choose appropriate fix or enter custom command
   - Review confirmation dialog
   - Execute

2. **Monitor execution:**
   - Watch real-time status updates
   - View command output
   - Check for errors

### Common Use Cases:

- **Network Issues** → Flush DNS Cache
- **VPN Problems** → Restart VPN Adapter
- **Outlook Slow** → Clear Outlook Cache
- **Need Diagnostics** → Network Diagnostics or System Info
- **Custom Fixes** → Enter PowerShell/CMD commands

---

## 🔧 Troubleshooting

### Agent Not Appearing in Device List?

**Check:**

- Agent is running (check console window)
- Device ID matches exactly
- Server URL is correct
- Wait 5-10 seconds for first poll

**Fix:**

```cmd
# Check agent logs
type tickit-agent.log

# Restart agent
node tickit-agent.js
```

### Tasks Not Executing?

**Check:**

- Agent console shows "Received X task(s)"
- User confirmation dialog appeared (if enabled)
- PowerShell execution policy

**Fix:**

```powershell
# Check execution policy
Get-ExecutionPolicy

# If needed (requires admin):
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Confirmation Dialog Not Showing?

**Check:**

- Agent is running in user context (not as system service)
- User is logged in to Windows
- PowerShell can show GUI dialogs

**Fix:**

- Run agent as logged-in user, not as Windows service
- Or use PM2 with user context

---

## 📚 Next Steps

1. ✅ **Migrations done**
2. ✅ **Agent deployed**
3. ✅ **System tested**
4. ⏭️ **Start using for real tickets**
5. ⏭️ **Optional: Integrate with AI autonomous fixer**

---

## 🎉 You're Ready!

The mini-agent system is now fully set up and ready to use. Start by testing with simple commands, then use it for real support scenarios.

**Need help?** Check `AGENT_SETUP_CHECKLIST.md` for detailed troubleshooting.
