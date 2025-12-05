# Render Cron Job Setup for GLPI Sync

This guide explains how to set up automatic GLPI ticket synchronization using Render Cron Jobs.

## Overview

The GLPI sync endpoint (`/api/glpi/sync`) polls the GLPI REST API every few minutes to sync ticket data to Supabase. Instead of running `npm sync:glpi` manually, we'll use Render's Cron Job feature to automate this.

## Prerequisites

1. Your application must be deployed on Render
2. Environment variables must be configured (see below)
3. The `/api/glpi/sync` endpoint must be accessible

## Setup Steps

### Option 1: Using Render Dashboard (Recommended)

1. **Go to Render Dashboard**
   - Navigate to your Render dashboard
   - Select your web service (the main Next.js app)

2. **Create a Cron Job**
   - Click on "Cron Jobs" in the left sidebar (or go to: https://dashboard.render.com/cron)
   - Click "New Cron Job"

3. **Configure the Cron Job**
   - **Name**: `glpi-sync-cron`
   - **Schedule**: `*/5 * * * *` (every 5 minutes)
     - Or use `*/10 * * * *` for every 10 minutes
     - Or use `0 * * * *` for every hour
   - **Command**: 
     ```bash
     curl -X GET https://your-app-name.onrender.com/api/glpi/sync?trigger=cron
     ```
     Replace `your-app-name` with your actual Render service URL
   
   - **Service**: Select your web service (tickit-web)
   - **Environment**: Select the same environment as your web service

4. **Environment Variables**
   - The cron job will inherit environment variables from the selected service
   - Ensure these are set in your web service:
     - `GLPI_BASE_URL`
     - `GLPI_APP_TOKEN`
     - `GLPI_USER_TOKEN`
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `JWT_SECRET`

5. **Save and Deploy**
   - Click "Create Cron Job"
   - The cron job will run automatically according to the schedule

### Option 2: Using render.yaml (Infrastructure as Code)

If you prefer Infrastructure as Code, you can use the `render.yaml` file:

1. **Add render.yaml to your repository** (already created at project root)
2. **Update the cron configuration** in `render.yaml`:
   ```yaml
   - type: cron
     name: glpi-sync-cron
     schedule: "*/5 * * * *"  # Every 5 minutes
     command: curl -X GET ${RENDER_SERVICE_URL}/api/glpi/sync?trigger=cron
     serviceId: your-service-id
   ```

3. **Connect repository to Render** and Render will automatically create the cron job

### Option 3: Using a Separate Worker Service

For more control, you can create a dedicated worker service:

1. **Create a new Background Worker** in Render
2. **Name**: `glpi-sync-worker`
3. **Build Command**: `npm install`
4. **Start Command**: Create a simple Node.js script that calls the API

Create `scripts/render-cron-worker.js`:
```javascript
const https = require('https');

const SERVICE_URL = process.env.RENDER_SERVICE_URL || process.env.NEXT_PUBLIC_APP_URL;
const SYNC_ENDPOINT = `${SERVICE_URL}/api/glpi/sync`;

async function runSync() {
  try {
    console.log(`🔄 Calling sync endpoint: ${SYNC_ENDPOINT}`);
    
    const response = await fetch(SYNC_ENDPOINT, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    console.log('✅ Sync completed:', JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('❌ Sync failed:', error);
    process.exit(1);
  }
}

// Run immediately
runSync();

// Schedule to run every 5 minutes
setInterval(runSync, 5 * 60 * 1000);
```

Then use this as your worker's start command.

## Schedule Formats

Cron schedules use standard cron syntax:

- `*/5 * * * *` - Every 5 minutes
- `*/10 * * * *` - Every 10 minutes
- `0 * * * *` - Every hour (at minute 0)
- `0 */6 * * *` - Every 6 hours
- `0 0 * * *` - Once daily (midnight)
- `*/1 * * * *` - Every minute (not recommended for production)

## Testing the Cron Job

### Manual Test

1. **Test the endpoint directly**:
   ```bash
   curl -X GET https://your-app-name.onrender.com/api/glpi/sync?trigger=cron
   ```

2. **Check the response**:
   ```json
   {
     "success": true,
     "triggered_by": "cron",
     "total": 10,
     "synced": [...],
     "failed": [],
     ...
   }
   ```

### View Cron Job Logs

1. Go to Render Dashboard
2. Select your Cron Job
3. Click on "Logs" tab
4. You should see output from each cron execution

## Monitoring

### Check Sync Status

You can check the sync status anytime:
```bash
curl https://your-app-name.onrender.com/api/glpi/sync
```

This returns:
```json
{
  "service": "glpi-polling-sync",
  "status": "active",
  "lastSyncTime": "2024-01-01T12:00:00Z",
  ...
}
```

### Set Up Alerts

1. In Render Dashboard, go to your Cron Job
2. Configure notification settings
3. Set up alerts for:
   - Failed executions
   - Execution timeouts
   - Error responses

## Troubleshooting

### Cron Job Not Running

1. **Check Schedule**: Verify the cron schedule is correct
2. **Check Service URL**: Ensure the URL in the command is correct
3. **Check Logs**: View cron job logs in Render Dashboard
4. **Verify Endpoint**: Test the endpoint manually with curl

### Sync Not Working

1. **Check Environment Variables**: Ensure all required env vars are set
2. **Check API Response**: Look at the sync endpoint logs
3. **Verify GLPI Connection**: Test GLPI credentials
4. **Check Supabase Connection**: Verify Supabase credentials

### Common Issues

**Issue**: Cron returns 404
- **Solution**: Ensure the endpoint URL is correct and includes the full path

**Issue**: Cron returns 500
- **Solution**: Check application logs for errors, verify environment variables

**Issue**: No tickets synced
- **Solution**: Check GLPI credentials, verify GLPI API is accessible from Render

## Environment Variables

Make sure these are set in your Render web service:

```env
GLPI_BASE_URL=https://your-glpi-instance.com
GLPI_APP_TOKEN=your_app_token
GLPI_USER_TOKEN=your_user_token
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
JWT_SECRET=your_jwt_secret
NODE_ENV=production
```

## Cost Considerations

- Render Cron Jobs are included in paid plans
- Each cron execution counts as a request to your web service
- Consider the frequency based on your ticket volume:
  - High volume: Every 5 minutes
  - Medium volume: Every 10-15 minutes
  - Low volume: Every hour

## Alternative: Self-Hosted Cron

If you prefer not to use Render Cron Jobs, you can:

1. Use an external cron service like:
   - [EasyCron](https://www.easycron.com/)
   - [cron-job.org](https://cron-job.org/)
   - [Uptime Robot](https://uptimerobot.com/)

2. Set the cron job to call:
   ```
   https://your-app-name.onrender.com/api/glpi/sync?trigger=cron
   ```

This completes the setup! Your GLPI sync will now run automatically every few minutes.

