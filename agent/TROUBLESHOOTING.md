# Agent Troubleshooting Guide

## Error: "fetch failed" or "Error polling for tasks"

This means the agent can't connect to your TickIT server.

### Check 1: Is TickIT Server Running?

**Open a new Command Prompt window and check:**

```cmd
cd C:\HackOps\TickIT
npm run dev
```

**You should see:**

```
- ready started server on 0.0.0.0:3000
- Local: http://localhost:3000
```

**If the server is not running:**

1. Keep that window open (server needs to keep running)
2. Go back to your agent window
3. The agent should automatically reconnect

### Check 2: Server URL Correct?

**If your TickIT is deployed (not localhost):**

1. Stop the agent (Ctrl+C)
2. Update the server URL:
   ```cmd
   set TICKIT_SERVER_URL=https://your-tickit-app.vercel.app
   node tickit-agent.js
   ```

**Or edit `start-agent.bat` and change:**

```batch
set TICKIT_SERVER_URL=https://your-actual-server-url.com
```

### Check 3: Firewall/Network Issues?

**Test if server is reachable:**

```cmd
curl http://localhost:3000/api/agent/tasks?deviceId=Akash
```

**Or in browser, try:**

```
http://localhost:3000/api/agent/tasks?deviceId=Akash
```

You should see a JSON response (even if it's an error, that means server is reachable).

### Check 4: Port Already in Use?

**If port 3000 is already in use:**

1. Check what's using port 3000:

   ```cmd
   netstat -ano | findstr :3000
   ```

2. Either:
   - Stop the other application
   - Or run TickIT on a different port:
     ```cmd
     set PORT=3001
     npm run dev
     ```
   - Then update agent:
     ```cmd
     set TICKIT_SERVER_URL=http://localhost:3001
     ```

---

## Quick Fix Steps

1. **Start TickIT Server** (in a separate window):

   ```cmd
   cd C:\HackOps\TickIT
   npm run dev
   ```

2. **Keep agent running** (in the other window)

3. **Wait 5-10 seconds** - agent will automatically retry

4. **Check TickIT UI:**
   - Open http://localhost:3000
   - Login
   - Open a ticket
   - Click "Run Agent Task"
   - Device "Akash" should appear

---

## Common Issues

### Issue: "Cannot GET /api/agent/tasks"

**Solution:** Make sure you're running the latest TickIT code with the agent API endpoints.

### Issue: Agent connects but device doesn't appear in UI

**Solution:**

- Wait 10-15 seconds for device registration
- Refresh the "Run Agent Task" modal
- Check device ID matches exactly (case-sensitive)

### Issue: Tasks created but not executing

**Solution:**

- Check agent logs for errors
- Verify PowerShell execution policy
- Check if user confirmation dialog appeared

---

## Still Having Issues?

1. **Check agent logs:**

   ```cmd
   type tickit-agent.log
   ```

2. **Check server logs** (in the npm run dev window)

3. **Verify API endpoint exists:**
   - Browser: http://localhost:3000/api/agent/tasks?deviceId=Akash
   - Should return JSON (even if empty tasks array)
