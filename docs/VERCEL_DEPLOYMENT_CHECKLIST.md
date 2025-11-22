# Vercel Deployment Checklist

Quick checklist to deploy GLPI sync to Vercel.

## ✅ Pre-Deployment Checklist

- [ ] Code is committed to Git
- [ ] `vercel.json` exists with cron configuration
- [ ] API route `/api/glpi/sync` exists and handles GET requests
- [ ] Environment variables are ready (GLPI and Supabase credentials)
- [ ] `sync_config` table exists in Supabase (run migration if needed)

## 🚀 Deployment Steps

### 1. Deploy to Vercel

**Option A: Using Vercel CLI**
```bash
# Install Vercel CLI (if not installed)
npm i -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

**Option B: Using Vercel Dashboard**
1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Click "Add New Project"
3. Import your Git repository
4. Deploy

### 2. Add Environment Variables

In Vercel Dashboard → Your Project → Settings → Environment Variables:

**Required:**
```
GLPI_BASE_URL=https://your-glpi-instance.com
GLPI_APP_TOKEN=your-app-token
GLPI_USER_TOKEN=your-user-token
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

**Important:**
- Add to **Production** environment
- Add to **Preview** if you want to test
- Never commit these to Git

### 3. Verify Cron Job

After deployment:
1. Go to Vercel Dashboard → Your Project → **Functions**
2. Check that `/api/glpi/sync` appears
3. Go to **Cron Jobs** tab
4. Verify cron is scheduled: `*/5 * * * *` (every 5 minutes)

### 4. Test the Deployment

```bash
# Test endpoint
curl https://your-app.vercel.app/api/glpi/sync

# Should return sync status
```

### 5. Monitor First Sync

1. Wait 5 minutes after deployment
2. Check Vercel Dashboard → **Logs**
3. Filter by function: `/api/glpi/sync`
4. Look for: `🕐 Vercel Cron triggered GLPI sync...`

## 🔍 Verification

### Check Sync is Working

1. **Vercel Logs**: Should show sync executions every 5 minutes
2. **Supabase**: Check `sync_config` table for updated `glpi_last_sync`
3. **Tickets**: Verify new tickets appear in `ticket_details` table

### SQL Queries to Verify

```sql
-- Check last sync time
SELECT * FROM sync_config WHERE key = 'glpi_last_sync';

-- Check recently synced tickets
SELECT id, name, updated_at 
FROM ticket_details 
ORDER BY updated_at DESC 
LIMIT 10;
```

## ⚙️ Customize Schedule

Edit `vercel.json` to change frequency:

```json
{
  "crons": [
    {
      "path": "/api/glpi/sync",
      "schedule": "*/10 * * * *"  // Every 10 minutes
    }
  ]
}
```

Then redeploy: `vercel --prod`

## 🐛 Troubleshooting

### Cron Not Running?
- Check Vercel Dashboard → Cron Jobs
- Verify `vercel.json` is in root directory
- Ensure project is deployed (not just preview)

### Environment Variables Not Working?
- Verify they're set in Production environment
- Check variable names match exactly (case-sensitive)
- Redeploy after adding variables

### Sync Failing?
- Check Vercel function logs
- Verify GLPI API credentials
- Check Supabase connection
- Test endpoint manually: `curl -X POST https://your-app.vercel.app/api/glpi/sync`

## 📊 Monitoring

- **Vercel Dashboard** → Logs: View function executions
- **Vercel Dashboard** → Functions: See execution metrics
- **Supabase**: Check `sync_config` table for sync history

## ✨ That's It!

Once deployed, the sync will run automatically every 5 minutes. No manual intervention needed! 🎉

