# Mini-Agent Implementation Summary

## ✅ What Was Built

A complete mini-agent system that allows TickIT to remotely execute scripts and commands on user machines (Windows).

## 🏗️ Architecture

### Components

1. **Database Schema** (`027_create_agent_tasks.sql`)

   - `agent_devices`: Stores registered devices
   - `agent_tasks`: Stores tasks to be executed

2. **Backend Services** (`src/services/agent-tasks.service.js`)

   - Device registration
   - Task creation and management
   - Task result updates

3. **API Endpoints**

   - `GET /api/agent/tasks?deviceId=PCNAME` - Agent polls for tasks (long-polling)
   - `POST /api/agent/result` - Agent posts execution results
   - `POST /api/agent/create-task` - Support creates tasks
   - `GET /api/agent/devices` - List all devices
   - `GET /api/agent/tasks/ticket?ticketId=xxx` - Get tasks for a ticket

4. **Windows Agent** (`agent/tickit-agent.js`)

   - Node.js script that runs on user machines
   - Long-polls server for tasks
   - Executes PowerShell, CMD, and script files
   - Posts results back to server

5. **UI Components**

   - `AgentTaskModal.jsx` - Modal for creating and monitoring tasks
   - Integrated into `EnhancedTicketDetail.jsx` with "Run Agent Task" button

6. **Script Templates** (`agent/scripts/`)
   - `flush-dns.ps1` - Flush DNS cache
   - `restart-vpn.ps1` - Restart VPN adapter
   - `clear-outlook-cache.ps1` - Clear Outlook cache
   - `network-diagnostics.ps1` - Network diagnostics
   - `system-info.ps1` - System information

## 🚀 Quick Start

### 1. Run Database Migration

```bash
# Apply migration to Supabase
# File: supabase-migrations/027_create_agent_tasks.sql
```

### 2. Deploy Agent to User Machine

```bash
# On user's Windows machine
cd TickIT/agent
set TICKIT_DEVICE_ID=PC-NAME
set TICKIT_SERVER_URL=http://your-server.com
node tickit-agent.js
```

### 3. Use from TickIT UI

1. Open a ticket
2. Click "Run Agent Task" button
3. Enter device ID or select from list
4. Choose a common fix or enter custom command
5. Click "Run Task"
6. Monitor execution in real-time

## 📋 Common Fixes Available

- ✅ Flush DNS Cache
- ✅ Restart VPN Adapter
- ✅ Clear Outlook Cache
- ✅ Network Diagnostics
- ✅ System Information
- ✅ Check Event Logs

## 🔒 Security

- Only support/admin users can create tasks
- Tasks are stored in database before execution
- All executions are logged with results
- Row-level security (RLS) on database tables

## 📊 How It Works

1. **Support creates task** → Stored in `agent_tasks` table with status `pending`
2. **Agent polls server** → `GET /api/agent/tasks?deviceId=PCNAME` (long-polling, waits up to 30s)
3. **Server returns pending tasks** → Agent receives task(s)
4. **Agent executes task** → Runs PowerShell/CMD/script locally
5. **Agent posts result** → `POST /api/agent/result` with output and status
6. **UI updates** → Task status and output displayed in modal

## 🔄 Long-Polling Details

- Agent polls every 5 seconds
- Server waits up to 30 seconds for new tasks
- If no tasks, server returns empty array
- Agent immediately polls again

## 📝 Example Usage

### From UI (Common Fix)

1. Click "Run Agent Task"
2. Enter device ID: `DESKTOP-ABC123`
3. Click "Flush DNS Cache" button
4. Click "Run Task"
5. Watch status change: `pending` → `running` → `completed`
6. View output: "DNS cache flushed successfully!"

### Custom PowerShell Command

1. Click "Run Agent Task"
2. Enter device ID
3. Select "PowerShell" from dropdown
4. Enter command:
   ```powershell
   Get-Process | Where-Object { $_.CPU -gt 100 } | Select-Object Name, CPU
   ```
5. Click "Run Task"

## 🎯 Next Steps

### Optional Enhancements

1. **WebSocket Support**: Replace long-polling with WebSocket for real-time communication
2. **Autonomous Integration**: Wire autonomous fixer to automatically create agent tasks
3. **Task Scheduling**: Add ability to schedule tasks for later execution
4. **Script Library**: UI to manage and version script templates
5. **Agent Installer**: Create installer/updater for easy deployment
6. **File Transfer**: Add ability to transfer files to/from agent

### Integration with Autonomous Fixer

To automatically create agent tasks from AI analysis:

```javascript
// In autonomous fixer service
if (fixableIssue && requiresLocalExecution) {
  await createTask({
    deviceId: ticket.deviceId,
    taskType: "powershell",
    command: generatedFixCommand,
    ticketId: ticket.id,
    ticketSource: "glpi",
  });
}
```

## 📚 Documentation

- **Setup Guide**: `docs/MINI_AGENT_SETUP.md`
- **Agent README**: `agent/README.md`
- **API Documentation**: See inline comments in API route files

## 🐛 Troubleshooting

### Agent Not Receiving Tasks

- Check device ID matches exactly
- Verify agent is polling (check logs)
- Check server URL is correct

### Tasks Not Executing

- Check PowerShell execution policy
- Verify command syntax
- Check agent logs for errors

### UI Not Showing Tasks

- Verify user has support/admin role
- Check browser console for errors
- Verify API endpoints are accessible

## ✨ Features

- ✅ Long-polling (efficient, no constant requests)
- ✅ Real-time status updates
- ✅ Multiple task types (PowerShell, CMD, Script)
- ✅ Common fixes pre-built
- ✅ Custom command support
- ✅ Audit logging
- ✅ Device management
- ✅ Ticket integration

---

**Status**: ✅ Complete and ready to use!
