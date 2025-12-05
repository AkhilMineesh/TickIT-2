# Windows Agent Deployment Guide

## Prerequisites

1. **Node.js 14+ installed**

   - Download from: https://nodejs.org/
   - Verify installation: `node --version`

2. **Windows 10/11** (PowerShell support required)

3. **Network access** to your TickIT server

---

## Method 1: Quick Test Deployment (Development)

### Step 1: Copy Agent Files

**Option A: If TickIT is on the same machine:**

```cmd
cd C:\HackOps\TickIT\agent
```

**Option B: If TickIT is on a different machine:**

1. Copy the `agent` folder to the Windows machine
2. Place it in a convenient location (e.g., `C:\TickIT-Agent\`)
3. Open Command Prompt in that folder

### Step 2: Configure Agent

**Set environment variables:**

```cmd
REM Set your unique device ID (use computer name or any unique identifier)
set TICKIT_DEVICE_ID=DESKTOP-ABC123

REM Set your TickIT server URL
REM For local development:
set TICKIT_SERVER_URL=http://localhost:3000

REM For production/deployed server:
REM set TICKIT_SERVER_URL=https://your-tickit-app.vercel.app
```

**OR use command-line arguments:**

```cmd
node tickit-agent.js --device-id DESKTOP-ABC123 --server-url http://localhost:3000
```

### Step 3: Run the Agent

```cmd
node tickit-agent.js
```

**You should see:**

```
[2024-01-15T10:30:00.000Z] [INFO] TickIT Agent starting...
[2024-01-15T10:30:00.001Z] [INFO] Device ID: DESKTOP-ABC123
[2024-01-15T10:30:00.002Z] [INFO] Server URL: http://localhost:3000
[2024-01-15T10:30:00.003Z] [INFO] Platform: win32 x64
```

**Keep this window open!** The agent needs to keep running.

### Step 4: Verify It's Working

1. Wait 5-10 seconds for the agent to poll the server
2. Check TickIT UI → Open a ticket → Click "Run Agent Task"
3. Your device should appear in the device dropdown

---

## Method 2: Production Deployment (Windows Service)

### Option A: Using PM2 (Recommended)

#### Step 1: Install PM2

```cmd
npm install -g pm2
```

#### Step 2: Start Agent as Service

```cmd
cd C:\TickIT-Agent

REM Start agent with PM2
pm2 start tickit-agent.js --name tickit-agent -- --device-id DESKTOP-ABC123 --server-url http://your-server.com

REM Save PM2 configuration
pm2 save

REM Setup PM2 to start on Windows boot
pm2 startup
```

#### Step 3: Manage Agent

```cmd
REM Check status
pm2 status

REM View logs
pm2 logs tickit-agent

REM Restart agent
pm2 restart tickit-agent

REM Stop agent
pm2 stop tickit-agent

REM Delete agent
pm2 delete tickit-agent
```

### Option B: Using Windows Task Scheduler

#### Step 1: Create Batch File

Create `start-agent.bat` in the agent folder:

```batch
@echo off
cd /d "C:\TickIT-Agent"
set TICKIT_DEVICE_ID=DESKTOP-ABC123
set TICKIT_SERVER_URL=http://your-server.com
node tickit-agent.js
```

#### Step 2: Create Task in Task Scheduler

1. Open **Task Scheduler** (search in Start menu)
2. Click **Create Basic Task**
3. **Name**: `TickIT Agent`
4. **Trigger**: "When the computer starts"
5. **Action**: "Start a program"
6. **Program/script**: `C:\TickIT-Agent\start-agent.bat`
7. **Start in**: `C:\TickIT-Agent`
8. Check **"Run whether user is logged on or not"**
9. Check **"Run with highest privileges"** (if needed)
10. Click **Finish**

#### Step 3: Test

1. Restart computer or manually run the task
2. Check if agent is running (check logs or TickIT UI)

---

## Method 3: Using NSSM (Non-Sucking Service Manager)

### Step 1: Download NSSM

1. Download from: https://nssm.cc/download
2. Extract to a folder (e.g., `C:\nssm\`)

### Step 2: Install as Service

```cmd
cd C:\nssm\win64

REM Install service
nssm install TickITAgent

REM In the GUI that opens:
REM - Path: C:\Program Files\nodejs\node.exe
REM - Startup directory: C:\TickIT-Agent
REM - Arguments: tickit-agent.js --device-id DESKTOP-ABC123 --server-url http://your-server.com
REM - Or set environment variables in Environment tab:
REM   TICKIT_DEVICE_ID=DESKTOP-ABC123
REM   TICKIT_SERVER_URL=http://your-server.com
```

### Step 3: Start Service

```cmd
nssm start TickITAgent
```

### Step 4: Manage Service

```cmd
REM Start
nssm start TickITAgent

REM Stop
nssm stop TickITAgent

REM Restart
nssm restart TickITAgent

REM Remove service
nssm remove TickITAgent
```

---

## Configuration Options

### Environment Variables

Create a `.env` file in the agent folder (optional):

```env
TICKIT_DEVICE_ID=DESKTOP-ABC123
TICKIT_SERVER_URL=http://localhost:3000
```

**Note:** The agent doesn't automatically load `.env` files. You need to set environment variables manually or use a tool like `dotenv`.

### Command-Line Arguments

```cmd
node tickit-agent.js --device-id PC-NAME --server-url http://localhost:3000
```

### Default Values

- **Device ID**: Uses computer hostname if not specified
- **Server URL**: Defaults to `http://localhost:3000` if not specified

---

## Verification

### Check Agent is Running

1. **Check logs:**

   ```cmd
   type tickit-agent.log
   ```

2. **Check in TickIT UI:**

   - Login as support/admin
   - Open a ticket
   - Click "Run Agent Task"
   - Your device should appear in dropdown

3. **Test a command:**
   - Select your device
   - Run "Flush DNS Cache"
   - Check if it executes

### Check Agent Status

The agent logs will show:

- Polling for tasks every 5 seconds
- Task execution logs
- Error messages (if any)

---

## Troubleshooting

### Agent Not Appearing in Device List

**Check:**

- Agent is running (check console/logs)
- Device ID matches exactly
- Server URL is correct
- Network connectivity to server
- Wait 5-10 seconds for first poll

**Fix:**

```cmd
REM Check logs
type tickit-agent.log

REM Restart agent
node tickit-agent.js
```

### PowerShell Execution Policy Error

**Error:** `ExecutionPolicy` restrictions

**Fix:**

```powershell
# Check current policy
Get-ExecutionPolicy

# Set policy (requires admin)
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser

# Or bypass for specific command (already done in agent code)
```

### User Confirmation Dialog Not Showing

**Issue:** Dialog doesn't appear when task requires confirmation

**Check:**

- Agent is running in user context (not system context)
- User is logged in to Windows
- PowerShell can show GUI dialogs

**Fix:**

- Run agent as logged-in user, not as Windows service
- Or use PM2 with user context

### Agent Crashes or Stops

**Check logs:**

```cmd
type tickit-agent.log
```

**Common issues:**

- Network connectivity problems
- Server URL incorrect
- Node.js version too old (need 14+)

**Fix:**

- Check network connection
- Verify server URL
- Update Node.js: https://nodejs.org/

---

## Security Considerations

1. **User Confirmation**: Always enable user confirmation for production
2. **Network Security**: Use HTTPS for production server URLs
3. **Device ID**: Use unique, identifiable device IDs
4. **Logs**: Review logs regularly for suspicious activity
5. **Permissions**: Agent runs with user permissions (not admin)

---

## Best Practices

1. **Use PM2** for production deployments (easiest to manage)
2. **Set unique device IDs** (use computer name or asset tag)
3. **Monitor logs** regularly
4. **Test commands** before running on production machines
5. **Keep agent updated** when you update TickIT

---

## Quick Reference

### Start Agent (Development)

```cmd
cd C:\TickIT-Agent
set TICKIT_DEVICE_ID=PC-NAME
set TICKIT_SERVER_URL=http://localhost:3000
node tickit-agent.js
```

### Start Agent (PM2)

```cmd
pm2 start tickit-agent.js --name tickit-agent -- --device-id PC-NAME --server-url http://server.com
pm2 save
```

### Check Status

```cmd
pm2 status
pm2 logs tickit-agent
```

### View Logs

```cmd
type tickit-agent.log
```

---

## Next Steps

After deploying the agent:

1. ✅ Verify it appears in TickIT UI
2. ✅ Test with a simple command
3. ✅ Test user confirmation flow
4. ✅ Start using for real support scenarios

**Need help?** Check the main documentation or logs for troubleshooting.
