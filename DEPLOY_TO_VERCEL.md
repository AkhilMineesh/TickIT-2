# Deploying GLPI Sync to Vercel

This guide will help you deploy your TickIT application to Vercel with automatic GLPI polling sync.

## Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com) if you don't have one
2. **GitHub/GitLab/Bitbucket**: Your code should be in a Git repository
3. **Environment Variables**: Have your GLPI and Supabase credentials ready

## Step 1: Prepare Your Repository

Make sure your code is committed and pushed to your Git repository:

```bash
git add .
git commit -m "Add GLPI polling sync service"
git push origin main
```

## Step 2: Deploy to Vercel

### Option A: Using Vercel CLI (Recommended)

1. **Install Vercel CLI** (if not already installed):

   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel**:

   ```bash
   vercel login
   ```

3. **Deploy your project**:

   ```bash
   vercel
   ```

   Follow the prompts:

   - Link to existing project? (No for first time)
   - Project name: `tickit` (or your preferred name)
   - Directory: `./` (current directory)
   - Override settings? (No)

4. **Deploy to production**:
   ```bash
   vercel --prod
   ```

### Option B: Using Vercel Dashboard

1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Click **"Add New Project"**
3. Import your Git repository
4. Configure project:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./` (if repo is at root)
   - **Build Command**: `npm run build` (auto-detected)
   - **Output Directory**: `.next` (auto-detected)
5. Click **"Deploy"**

## Step 3: Configure Environment Variables

**Critical**: Set these environment variables in Vercel Dashboard:

1. Go to your project in Vercel Dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add the following variables:

### Required Variables

```
GLPI_BASE_URL=https://your-glpi-instance.com
GLPI_APP_TOKEN=your-glpi-app-token
GLPI_USER_TOKEN=your-glpi-user-token
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Optional Variables

```
GLPI_LAST_SYNC=2025-01-01T00:00:00Z  (Optional - will be stored in DB)
```

**Important**:

- Add these to **Production**, **Preview**, and **Development** environments
- Use Vercel's environment variable encryption
- Never commit these to Git

## Step 4: Verify Cron Configuration

The cron job is already configured in `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/glpi/sync",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

This runs every 5 minutes. To change the schedule:

- `*/5 * * * *` - Every 5 minutes
- `*/10 * * * *` - Every 10 minutes
- `0 * * * *` - Every hour
- `0 */6 * * *` - Every 6 hours

**Note**: After changing `vercel.json`, redeploy your project.

## Step 5: Verify Deployment

### Check Cron Status

1. Go to Vercel Dashboard → Your Project → **Functions**
2. Look for `/api/glpi/sync` in the functions list
3. Check **Cron Jobs** tab to see scheduled executions

### Test the Endpoint

```bash
# Test sync endpoint
curl https://your-app.vercel.app/api/glpi/sync

# Check status
curl https://your-app.vercel.app/api/glpi/sync
```

### Monitor Logs

1. Go to Vercel Dashboard → Your Project → **Logs**
2. Filter by function: `/api/glpi/sync`
3. Look for cron execution logs every 5 minutes

## Step 6: Verify Sync is Working

### Check Function Logs

In Vercel Dashboard → Logs, you should see:

- `🕐 Vercel Cron triggered GLPI sync...`
- `✅ GLPI sync completed`
- Sync statistics

### Check Supabase

Run this SQL to verify tickets are being synced:

```sql
-- Check recently synced tickets
SELECT
  id,
  name,
  updated_at,
  created_at
FROM ticket_details
ORDER BY updated_at DESC
LIMIT 10;

-- Check last sync time
SELECT * FROM sync_config WHERE key = 'glpi_last_sync';
```

## Troubleshooting

### Issue: Cron not running

**Check:**

1. Verify `vercel.json` is in the root directory
2. Check cron configuration in Vercel Dashboard → Settings → Cron Jobs
3. Ensure the project is deployed (not just preview)

**Solution:**

- Redeploy the project: `vercel --prod`
- Check Vercel Dashboard for cron job status

### Issue: Environment variables not loading

**Check:**

1. Verify variables are set in Vercel Dashboard
2. Check they're added to the correct environment (Production)
3. Ensure variable names match exactly (case-sensitive)

**Solution:**

- Re-add environment variables
- Redeploy: `vercel --prod`

### Issue: Sync failing in production

**Check:**

1. View function logs in Vercel Dashboard
2. Check for error messages
3. Verify GLPI API credentials are correct

**Solution:**

- Check logs for specific error messages
- Test GLPI API connection manually
- Verify Supabase connection

### Issue: Cron running but no tickets syncing

**Check:**

1. Check last sync time in Supabase
2. Verify tickets exist in GLPI
3. Check if date filter is too restrictive

**Solution:**

- Reset sync time: `DELETE FROM sync_config WHERE key = 'glpi_last_sync';`
- Or manually trigger: `POST https://your-app.vercel.app/api/glpi/sync`

## Monitoring

### Set Up Alerts (Optional)

1. **Vercel Alerts**: Configure in Vercel Dashboard → Settings → Notifications
2. **Function Errors**: Monitor in Vercel Dashboard → Logs
3. **Supabase Monitoring**: Check sync frequency in database

### Check Sync Health

Create a monitoring endpoint or dashboard to check:

- Last successful sync time
- Number of tickets synced
- Error rates
- Sync duration

## Cost Considerations

**Vercel Cron Jobs:**

- Free tier: Limited cron executions
- Pro tier: More frequent cron jobs
- Check [Vercel pricing](https://vercel.com/pricing) for details

**Function Execution:**

- Each sync runs as a serverless function
- Execution time affects billing
- Monitor function duration in logs

## Best Practices

1. **Monitor Logs Regularly**: Check for errors or warnings
2. **Set Reasonable Limits**: Use `maxTickets` to prevent long executions
3. **Handle Errors Gracefully**: The sync continues even if some tickets fail
4. **Test Before Production**: Use preview deployments to test
5. **Keep Environment Variables Secure**: Never commit to Git

## Next Steps

After deployment:

1. ✅ Verify cron is running (check Vercel Dashboard)
2. ✅ Check function logs for successful syncs
3. ✅ Verify tickets in Supabase
4. ✅ Monitor for any errors
5. ✅ Set up alerts if needed

## Manual Testing After Deployment

```bash
# Test the endpoint
curl https://your-app.vercel.app/api/glpi/sync

# Trigger manual sync
curl -X POST https://your-app.vercel.app/api/glpi/sync \
  -H "Content-Type: application/json" \
  -d '{"maxTickets": 10}'
```

## Schedule Customization

To change the cron schedule, edit `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/glpi/sync",
      "schedule": "*/10 * * * *" // Every 10 minutes
    }
  ]
}
```

Then redeploy:

```bash
vercel --prod
```

## Support

If you encounter issues:

1. Check Vercel function logs
2. Review error messages
3. Verify environment variables
4. Test GLPI API connection
5. Check Supabase connection

The sync will run automatically every 5 minutes once deployed! 🚀
