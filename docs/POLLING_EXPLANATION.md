# GLPI Polling System - How It Works

## Quick Answer

**The polling system does NOT run automatically when you start the application locally.**

- **In Production (Vercel)**: ✅ Runs automatically every 5 minutes via Vercel Cron
- **In Development (Local)**: ❌ You need to manually trigger it

## How It Works

### Production (Vercel)

When deployed to Vercel:
1. Vercel reads `vercel.json` and sets up a cron job
2. Every 5 minutes, Vercel automatically calls `POST /api/glpi/sync`
3. The sync runs in the background without any manual intervention
4. You can monitor it in Vercel's function logs

**No code changes needed** - it just works automatically once deployed.

### Development (Local)

When running `npm run dev` locally:
- The cron job does NOT run (Vercel cron only works in production)
- You need to manually trigger the sync

## Ways to Trigger Sync in Development

### Option 1: Use the Test Script (Recommended)

```bash
# Test with small batch
npm run sync:glpi:test -- --max-tickets 10

# Full sync
npm run sync:glpi
```

### Option 2: Call the API Endpoint Manually

```bash
# Start your dev server
npm run dev

# In another terminal, trigger sync
curl -X POST http://localhost:3000/api/glpi/sync \
  -H "Content-Type: application/json" \
  -d '{"maxTickets": 10}'
```

### Option 3: Set Up Local Cron (Advanced)

If you want automatic polling in development, you can use a local cron tool:

**On macOS/Linux:**
```bash
# Add to crontab (runs every 5 minutes)
*/5 * * * * cd /path/to/TickIT && curl -X POST http://localhost:3000/api/glpi/sync > /dev/null 2>&1
```

**Or use a Node.js cron package:**
```bash
npm install node-cron
```

Then create a script that runs the sync periodically.

## Setting Up Automatic Polling for Local Development

If you want automatic polling when running locally, you can add this to your Next.js app:

### Create a Polling Service Wrapper

Create `src/lib/start-polling.js`:

```javascript
import { glpiPollingService } from "@/services/glpi-polling.service";

let pollingInterval = null;

export function startPolling(intervalMinutes = 5) {
  if (pollingInterval) {
    console.log("⚠️ Polling already started");
    return;
  }

  // Only start in development
  if (process.env.NODE_ENV !== 'development') {
    console.log("ℹ️ Polling runs via Vercel Cron in production");
    return;
  }

  console.log(`🚀 Starting local polling (every ${intervalMinutes} minutes)`);
  
  // Run immediately
  glpiPollingService.syncTicketsFromGLPI({ maxTickets: 100 }).catch(console.error);

  // Then run on interval
  pollingInterval = setInterval(() => {
    glpiPollingService.syncTicketsFromGLPI({ maxTickets: 100 }).catch(console.error);
  }, intervalMinutes * 60 * 1000);
}

export function stopPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
    console.log("🛑 Polling stopped");
  }
}
```

### Add to Your App (Optional)

In `src/app/layout.js` or a server component:

```javascript
// Only in development
if (process.env.NODE_ENV === 'development') {
  import('./lib/start-polling').then(({ startPolling }) => {
    startPolling(5); // Every 5 minutes
  });
}
```

**Note:** This is optional. The recommended approach is to use the scripts or API calls for local development.

## Summary

| Environment | Automatic? | How It Works |
|------------|------------|--------------|
| **Production (Vercel)** | ✅ Yes | Vercel Cron calls `/api/glpi/sync` every 5 minutes |
| **Development (Local)** | ❌ No | Use scripts (`npm run sync:glpi`) or call API manually |

## Recommended Workflow

1. **During Development:**
   - Use `npm run sync:glpi:test` to test syncs
   - Use `npm run sync:glpi` for full syncs
   - Call the API endpoint when needed

2. **In Production:**
   - Deploy to Vercel
   - Cron job runs automatically
   - Monitor via Vercel function logs

3. **For Testing:**
   - Use the test scripts with limited tickets
   - Check sync status via `GET /api/glpi/sync`
   - Verify tickets in Supabase

## Checking if Sync is Running

### In Production
- Check Vercel Dashboard → Functions → Logs
- Look for `/api/glpi/sync` executions every 5 minutes

### In Development
- Check your terminal for script output
- Or check API response: `curl http://localhost:3000/api/glpi/sync`

## Troubleshooting

**Q: Why isn't sync running automatically locally?**
A: Vercel Cron only works in production. Use the scripts or API calls for local development.

**Q: How do I test the cron job?**
A: Deploy to Vercel (even a preview deployment) and check the function logs.

**Q: Can I change the cron schedule?**
A: Yes, edit `vercel.json` and change the schedule (e.g., `*/10 * * * *` for every 10 minutes).

