# SLA Cron Job Setup Guide

## Overview

The SLA cron job processes all active tickets every 5 minutes to:

- Update time elapsed and remaining
- Check for deadline breaches
- Send alerts for warnings, critical thresholds, and breaches
- Update SLA status (pending → met/breached)

## Current Configuration

The cron job is configured in `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/sla/cron",
      "schedule": "*/15 * * * *"
    }
  ]
}
```

This runs every 5 minutes (`*/5 * * * *`) for more accurate SLA tracking and faster breach detection.

## How It Works

### On Vercel (Production)

- Vercel automatically runs the cron job based on `vercel.json`
- No additional setup needed
- Runs serverless functions

### Local Development

Vercel cron jobs **don't run locally**. You have two options:

#### Option 1: Manual Testing

Use the test script:

```bash
node src/scripts/test-cron-job.js
```

Or call the endpoint directly:

```bash
# If server is running
curl -X POST http://localhost:3000/api/sla/cron

# Or with GET
curl http://localhost:3000/api/sla/cron
```

#### Option 2: External Cron Service

Set up an external cron service (e.g., cron-job.org) to call your endpoint:

- **URL**: `https://your-domain.com/api/sla/cron`
- **Method**: POST
- **Schedule**: Every 5 minutes
- **Headers** (if CRON_SECRET is set):
  ```
  Authorization: Bearer YOUR_CRON_SECRET
  ```

## Authentication

The cron endpoint supports optional authentication via `CRON_SECRET`:

1. **If `CRON_SECRET` is set in environment variables:**

   - Requests must include: `Authorization: Bearer YOUR_CRON_SECRET`
   - Vercel automatically includes this for cron jobs
   - External cron services need to add this header

2. **If `CRON_SECRET` is NOT set:**
   - Endpoint is publicly accessible (for local dev)
   - ⚠️ **Warning**: Don't leave this unset in production!

## Testing the Cron Job

### Test Script

```bash
cd C:\HackOps\TickIT
node src/scripts/test-cron-job.js
```

### Manual API Call

```bash
# Start your dev server first
npm run dev

# In another terminal
curl -X POST http://localhost:3000/api/sla/cron
```

### Check Logs

The cron job logs:

- `🔄 Starting SLA cron job...`
- `✅ SLA cron job completed in Xs`
- `❌ SLA cron error:` (if errors occur)

## Troubleshooting

### Cron Job Not Running on Vercel

1. **Check vercel.json:**

   ```bash
   cat vercel.json
   ```

   Ensure the cron configuration is present.

2. **Check Vercel Dashboard:**

   - Go to your project → Settings → Cron Jobs
   - Verify the cron job is listed
   - Check execution logs

3. **Verify Endpoint:**
   - Test manually: `POST /api/sla/cron`
   - Should return `{ success: true, ... }`

### Cron Job Failing

1. **Check Server Logs:**

   - Look for error messages in Vercel logs
   - Check for database connection issues
   - Verify SLA definitions exist

2. **Test Manually:**

   ```bash
   node src/scripts/test-cron-job.js
   ```

3. **Check Environment Variables:**
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET` (optional)

### Authentication Errors

If you see "Unauthorized":

- Check that `CRON_SECRET` matches in:
  - Environment variables
  - Request header: `Authorization: Bearer YOUR_SECRET`
- For Vercel cron jobs, ensure `CRON_SECRET` is set in project settings

## Monitoring

### Check Cron Execution

```sql
-- Check recent SLA tracking updates
SELECT
  ticket_id,
  last_checked_at,
  response_status,
  resolution_status,
  time_remaining_response,
  time_remaining_resolution
FROM sla_tracking
ORDER BY last_checked_at DESC
LIMIT 10;
```

### Check for Alerts

```sql
-- Recent breach alerts
SELECT
  ticket_id,
  alert_type,
  alert_category,
  message,
  sent_at
FROM sla_alerts
WHERE alert_type = 'breached'
ORDER BY sent_at DESC
LIMIT 10;
```

## Schedule Options

Current: Every 5 minutes (`*/5 * * * *`) - Recommended for accurate SLA tracking

Other options:

- Every 15 minutes: `*/15 * * * *` (less frequent, lower cost)
- Every hour: `0 * * * *` (not recommended for SLA tracking)
- Every 30 minutes: `*/30 * * * *` (less accurate)

Update in `vercel.json` if needed.

## Next Steps

1. ✅ **Update SLA times** - Run migration `002_update_sla_times_for_testing.sql`
2. ✅ **Test cron endpoint** - Use test script or manual API call
3. ✅ **Verify on Vercel** - Check cron job is running in dashboard
4. ✅ **Monitor alerts** - Check notification bell for breaches
