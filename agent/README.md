# TickIT Mini-Agent

A lightweight Node.js agent that runs on Windows machines to execute remote tasks from the TickIT server.

## Quick Start

```bash
# Set your device ID and server URL
set TICKIT_DEVICE_ID=MY-PC-NAME
set TICKIT_SERVER_URL=http://your-tickit-server.com

# Run the agent
node tickit-agent.js
```

## Features

- ✅ Long-polling for tasks (efficient, no constant requests)
- ✅ PowerShell, CMD, and script execution
- ✅ Automatic device registration
- ✅ Real-time status updates
- ✅ Local logging
- ✅ Graceful shutdown handling

## Requirements

- Node.js 14 or higher
- Windows 10/11
- Network access to TickIT server

## Configuration

### Environment Variables

- `TICKIT_DEVICE_ID`: Unique identifier for this device (default: hostname)
- `TICKIT_SERVER_URL`: URL of TickIT server (default: http://localhost:3000)

### Command-Line Arguments

```bash
node tickit-agent.js --device-id PC-NAME --server-url http://localhost:3000
```

## Running as a Service

### Using PM2 (Recommended)

```bash
# Install PM2 globally
npm install -g pm2

# Start agent
pm2 start tickit-agent.js --name tickit-agent -- --device-id PC-NAME --server-url http://localhost:3000

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

### Using Windows Task Scheduler

1. Open Task Scheduler
2. Create Basic Task
3. Set trigger: "When the computer starts"
4. Action: Start a program
5. Program: `node`
6. Arguments: `C:\path\to\tickit-agent.js --device-id PC-NAME --server-url http://localhost:3000`
7. Start in: `C:\path\to\agent\directory`

## Logs

Logs are written to `tickit-agent.log` in the same directory as the agent script.

## Troubleshooting

See [MINI_AGENT_SETUP.md](../docs/MINI_AGENT_SETUP.md) for detailed troubleshooting guide.
