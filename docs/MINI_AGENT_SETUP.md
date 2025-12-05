# TickIT Mini-Agent Setup Guide

## Overview

The TickIT Mini-Agent is a lightweight Node.js application that runs on user machines (Windows) to execute remote tasks. It uses long-polling to check for tasks from the TickIT server and executes them locally.

## Architecture

```
┌─────────────────┐         ┌──────────────────┐         ┌──────────────┐
│  TickIT Server  │────────▶│  Supabase DB     │◀────────│  Mini-Agent  │
│  (Next.js API)  │         │  (agent_tasks)   │         │  (Node.js)   │
└─────────────────┘         └──────────────────┘         └──────────────┘
       │                                                         │
       │ 1. Create Task                                          │
       │─────────────────────────────────────────────────────────▶
       │                                                         │
       │                         2. Poll for Tasks               │
       │◀────────────────────────────────────────────────────────│
       │                                                         │
       │                         3. Execute Task                 │
       │                         (PowerShell/CMD)                │
       │                                                         │
       │                         4. Post Result                  │
       │◀────────────────────────────────────────────────────────│
```

## Features

- **Long-Polling**: Agent polls server every 5 seconds, server waits up to 30 seconds for new tasks
- **Task Types**: PowerShell, CMD, and Script file execution
- **Common Fixes**: Pre-built scripts for common IT tasks
- **Real-time Status**: Task status updates in real-time
- **Audit Logging**: All tasks are logged with execution results

## Installation

### 1. Prerequisites

- Node.js 14+ installed on the target machine
- Windows 10/11 (PowerShell support)
- Network access to TickIT server

### 2. Install Agent

```bash
# Navigate to agent directory
cd TickIT/agent

# Install dependencies (if any)
npm install

# Or just run directly (Node.js built-in modules only)
node tickit-agent.js
```

### 3. Configure Agent

Set environment variables or pass as command-line arguments:

```bash
# Option 1: Environment variables
set TICKIT_DEVICE_ID=PC-NAME
set TICKIT_SERVER_URL=http://localhost:3000
node tickit-agent.js

# Option 2: Command-line arguments
node tickit-agent.js --device-id PC-NAME --server-url http://localhost:3000

# Option 3: Default (uses hostname as device ID)
node tickit-agent.js
```

### 4. Run as Windows Service (Optional)

To run the agent as a Windows service, use a tool like `node-windows` or `pm2`:

```bash
# Using pm2
npm install -g pm2
pm2 start tickit-agent.js --name tickit-agent -- --device-id PC-NAME --server-url http://localhost:3000
pm2 save
pm2 startup
```

## Usage

### From TickIT UI

1. Open a ticket in the support dashboard
2. Click "Run Agent Task" button
3. Select or enter device ID
4. Choose a common fix or enter custom command
5. Click "Run Task"
6. Monitor execution status and output

### Common Fixes Available

- **Flush DNS Cache**: `ipconfig /flushdns`
- **Restart VPN Adapter**: Restarts VPN network adapter
- **Clear Outlook Cache**: Removes Outlook cache files
- **Network Diagnostics**: Runs network tests and ping
- **System Information**: Gathers system and hardware info
- **Check Event Logs**: Views recent system errors

### Custom Commands

You can also run custom PowerShell or CMD commands:

**PowerShell Example:**

```powershell
Get-Process | Where-Object { $_.CPU -gt 100 } | Select-Object Name, CPU
```

**CMD Example:**

```cmd
systeminfo | findstr /C:"OS Name" /C:"OS Version"
```

## API Endpoints

### Agent Endpoints (Called by Agent)

#### `GET /api/agent/tasks?deviceId=PCNAME`

- **Purpose**: Agent polls for pending tasks
- **Method**: GET
- **Query Params**: `deviceId` (required)
- **Response**: `{ success: true, tasks: [...] }`
- **Long-Polling**: Waits up to 30 seconds for new tasks

#### `POST /api/agent/result`

- **Purpose**: Agent posts execution results
- **Method**: POST
- **Body**:
  ```json
  {
    "taskId": "uuid",
    "deviceId": "PCNAME",
    "status": "completed|failed|running",
    "output": "command output",
    "error": "error message",
    "exitCode": 0,
    "executionTimeMs": 1234
  }
  ```

### Support Endpoints (Called by UI)

#### `POST /api/agent/create-task`

- **Purpose**: Create a task for an agent
- **Method**: POST
- **Auth**: Support/Admin only
- **Body**:
  ```json
  {
    "deviceId": "PCNAME",
    "taskType": "powershell|cmd|script",
    "command": "command to execute",
    "parameters": {},
    "ticketId": "optional",
    "ticketSource": "glpi|sap"
  }
  ```

#### `GET /api/agent/devices`

- **Purpose**: List all registered devices
- **Method**: GET
- **Auth**: Support/Admin only
- **Response**: `{ success: true, devices: [...] }`

## Database Schema

### `agent_devices`

- `id`: UUID (primary key)
- `device_id`: TEXT (unique identifier)
- `device_name`: TEXT
- `os_info`: JSONB
- `last_seen_at`: TIMESTAMPTZ
- `status`: TEXT ('online', 'offline', 'busy')

### `agent_tasks`

- `id`: UUID (primary key)
- `device_id`: TEXT (foreign key)
- `ticket_id`: TEXT (optional)
- `ticket_source`: TEXT ('glpi' or 'sap')
- `task_type`: TEXT ('powershell', 'cmd', 'script')
- `command`: TEXT
- `parameters`: JSONB
- `status`: TEXT ('pending', 'running', 'completed', 'failed', 'cancelled')
- `created_by_user_id`: UUID
- `result_output`: TEXT
- `result_error`: TEXT
- `result_exit_code`: INTEGER
- `execution_time_ms`: INTEGER

## Security

- **Authentication**: Only support/admin users can create tasks
- **Device Registration**: Devices register themselves with unique IDs
- **Task Validation**: Tasks are stored in database before execution
- **Audit Logging**: All tasks and results are logged
- **RLS Policies**: Row-level security on database tables

## Troubleshooting

### Agent Not Receiving Tasks

1. Check device ID matches exactly
2. Verify agent is polling: Check logs in `tickit-agent.log`
3. Check server URL is correct
4. Verify network connectivity

### Tasks Not Executing

1. Check PowerShell execution policy: `Get-ExecutionPolicy`
2. Verify command syntax is correct
3. Check agent logs for errors
4. Verify user has permissions to run commands

### Agent Crashes

1. Check Node.js version: `node --version` (should be 14+)
2. Check log file: `tickit-agent.log`
3. Verify all required modules are available
4. Check Windows Event Viewer for system errors

## Script Templates

Script templates are located in `TickIT/agent/scripts/`:

- `flush-dns.ps1`: Flush DNS cache
- `restart-vpn.ps1`: Restart VPN adapter
- `clear-outlook-cache.ps1`: Clear Outlook cache
- `network-diagnostics.ps1`: Network diagnostics
- `system-info.ps1`: System information

You can reference these scripts using the `script` task type:

```json
{
  "taskType": "script",
  "command": "C:\\path\\to\\agent\\scripts\\flush-dns.ps1",
  "parameters": {}
}
```

## Integration with Autonomous Fixer

The mini-agent can be integrated with the autonomous fixer to automatically create tasks based on ticket analysis. This allows the AI to:

1. Analyze ticket description
2. Identify fixable issues
3. Create agent tasks automatically
4. Execute fixes on user machines
5. Report results back to ticket

## Next Steps

- Add WebSocket support for real-time communication
- Implement task scheduling
- Add script library management
- Create agent installer/updater
- Add remote file transfer capabilities
