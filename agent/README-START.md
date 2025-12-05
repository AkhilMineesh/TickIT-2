# Quick Start - TickIT Agent

## 🚀 Easiest Way to Start

### Option 1: Double-Click to Start (Recommended)

1. **Double-click `start-agent.bat`**
   - Uses your computer name as device ID
   - Connects to `http://localhost:3000`
   - That's it! Agent will start running

### Option 2: Custom Configuration

1. **Double-click `start-agent-custom.bat`**
   - Prompts you for Device ID (or press Enter for default)
   - Prompts you for Server URL (or press Enter for default)
   - Starts the agent

---

## 📋 Manual Start (If Needed)

If the batch files don't work, open Command Prompt and run:

```cmd
cd C:\HackOps\TickIT\agent
set TICKIT_DEVICE_ID=YOUR-PC-NAME
set TICKIT_SERVER_URL=http://localhost:3000
node tickit-agent.js
```

---

## ✅ Verify It's Working

1. Wait 5-10 seconds after starting
2. Open TickIT in browser
3. Login as support/admin
4. Open any ticket
5. Click "Run Agent Task" button
6. Your device should appear in the dropdown!

---

## 🛑 To Stop the Agent

- Press `Ctrl+C` in the window
- Or close the Command Prompt window

---

## 📝 Notes

- Keep the agent window open while using it
- Agent will automatically reconnect if connection is lost
- Logs are saved to `tickit-agent.log` in the same folder
