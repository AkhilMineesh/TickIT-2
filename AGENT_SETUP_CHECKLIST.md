# Mini-Agent Setup Checklist

## ✅ Step 1: Database Migration (COMPLETED)

The migration `027_create_agent_tasks.sql` has been created and should be run. If you haven't run it yet:

1. Go to your Supabase Dashboard
2. Navigate to SQL Editor
3. Run the migration file: `027_create_agent_tasks.sql`
4. If you want user confirmation features, also run: `028_add_user_confirmation_to_agent_tasks.sql`

**Verify it worked:**

```sql
-- Check if tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_name IN ('agent_devices', 'agent_tasks');

-- Check if columns exist
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'agent_tasks';
```

---

## ✅ Step 2: Deploy Agent to a Windows Machine

### Option A: Quick Test (Development)

1. **Copy agent files to a Windows machine:**

   - Copy the `TickIT/agent/` folder to the Windows machine
   - Or clone the repo on the Windows machine

2. **Install Node.js** (if not already installed):

   - Download from https://nodejs.org/
   - Version 14 or higher required

3. **Configure and run the agent:**

   ```cmd
   cd TickIT\agent

   REM Set your device ID (use your computer name or a unique identifier)
   set TICKIT_DEVICE_ID=MY-PC-NAME

   REM Set your TickIT server URL
   set TICKIT_SERVER_URL=http://localhost:3000
   REM Or if deployed: set TICKIT_SERVER_URL=https://your-tickit-app.vercel.app

   REM Run the agent
   node tickit-agent.js
   ```

4. **Verify it's running:**
   - You should see logs like:
     ```
     [timestamp] [INFO] TickIT Agent starting...
     [timestamp] [INFO] Device ID: MY-PC-NAME
     [timestamp] [INFO] Server URL: http://localhost:3000
     [timestamp] [INFO] Platform: win32 x64
     ```

### Option B: Production Setup (Windows Service)

1. **Install PM2 globally:**

   ```cmd
   npm install -g pm2
   ```

2. **Start agent as a service:**

   ```cmd
   cd TickIT\agent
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

## ✅ Step 3: Test the System

### Test 1: Verify Device Registration

1. **Start the agent** on a Windows machine
2. **Wait 5-10 seconds** for it to poll the server
3. **Check in TickIT UI:**
   - Login as support/admin
   - Open a ticket
   - Click "Run Agent Task"
   - You should see your device in the device dropdown

### Test 2: Run a Simple Command

1. **In TickIT UI:**

   - Open a ticket
   - Click "Run Agent Task"
   - Select your device from dropdown
   - Click "Flush DNS Cache" (or any common fix)
   - Click "Run Task"

2. **On the Windows machine:**

   - If user confirmation is enabled, a Windows message box will appear
   - Click "Yes" to approve
   - Watch the agent logs for execution

3. **In TickIT UI:**
   - Watch the task status change: `pending` → `awaiting_confirmation` → `running` → `completed`
   - View the command output

### Test 3: Custom Command

1. **In TickIT UI:**

   - Click "Run Agent Task"
   - Enter device ID
   - Select "PowerShell" from dropdown
   - Enter command: `Get-Date | Out-String`
   - Click "Run Task"

2. **Verify output** shows the current date/time

---

## ✅ Step 4: Use in Production

### For Support Staff:

1. **When a ticket comes in:**

   - Open the ticket
   - Click "Run Agent Task" button
   - Select the user's device (or enter device ID)
   - Choose a common fix or enter custom command
   - Review the confirmation dialog
   - Click "Confirm & Execute"

2. **Monitor execution:**
   - Watch status updates in real-time
   - View command output
   - Check for errors

### Common Use Cases:

- **Flush DNS**: When user has network issues
- **Restart VPN**: When VPN connection is stuck
- **Clear Outlook Cache**: When Outlook is slow/corrupted
- **Network Diagnostics**: To gather network info
- **System Info**: To check hardware/OS details

---

## ✅ Step 5: Troubleshooting

### Agent Not Appearing in Device List

**Check:**

- Agent is running (check logs)
- Device ID matches exactly
- Server URL is correct
- Network connectivity to server
- Agent has polled at least once (wait 5-10 seconds)

**Fix:**

```cmd
REM Check agent logs
type tickit-agent.log

REM Restart agent
node tickit-agent.js
```

### Tasks Not Executing

**Check:**

- Agent is receiving tasks (check logs)
- User confirmation dialog appeared (if enabled)
- PowerShell execution policy allows scripts

**Fix:**

```powershell
# Check execution policy
Get-ExecutionPolicy

# If needed, set policy (requires admin)
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### User Confirmation Dialog Not Appearing

**Check:**

- Agent is running in user context (not system context)
- Windows user session is active
- PowerShell can show GUI dialogs

**Fix:**

- Run agent as the logged-in user, not as a service
- Or use PM2 with user context

---

## ✅ Step 6: Integration with Autonomous Fixer (Optional)

To automatically create agent tasks from AI analysis:

1. **Modify autonomous fixer service** to detect fixable issues
2. **Create agent tasks** when local execution is needed
3. **Link tasks to tickets** for tracking

Example integration point:

- In `src/services/action-executor.service.js`
- When AI suggests a fix that requires local execution
- Create an agent task automatically

---

## 📋 Quick Reference

### Agent Commands

```cmd
# Start agent
node tickit-agent.js

# With environment variables
set TICKIT_DEVICE_ID=PC-NAME
set TICKIT_SERVER_URL=http://localhost:3000
node tickit-agent.js

# With command-line args
node tickit-agent.js --device-id PC-NAME --server-url http://localhost:3000
```

### API Endpoints

- `GET /api/agent/tasks?deviceId=PCNAME` - Agent polls for tasks
- `POST /api/agent/result` - Agent posts results
- `POST /api/agent/create-task` - Support creates tasks
- `GET /api/agent/devices` - List all devices
- `GET /api/agent/tasks/ticket?ticketId=xxx` - Get tasks for ticket

### Common PowerShell Commands

```powershell
# Flush DNS
ipconfig /flushdns

# Restart VPN
Get-NetAdapter | Where-Object { $_.Name -like "*VPN*" } | Restart-NetAdapter

# System Info
Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version

# Network Test
Test-Connection -ComputerName 8.8.8.8 -Count 4
```

---

## 🎯 Next Steps Summary

1. ✅ **Migration complete** - Tables created
2. ⏭️ **Deploy agent** - Run on a Windows machine
3. ⏭️ **Test basic flow** - Run a simple command
4. ⏭️ **Test user confirmation** - Verify approval dialog
5. ⏭️ **Use in production** - Start using for real tickets
6. ⏭️ **Optional: Integrate with AI** - Auto-create tasks from autonomous fixer

---

**Status**: Ready to deploy! 🚀
