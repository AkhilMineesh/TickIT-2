# GLPI Sync Quick Start Guide

This guide will help you set up and test the GLPI polling sync service in 5 minutes.

## Step 1: Run the Migration (2 minutes)

### Option A: Using Supabase Dashboard (Recommended)

1. Open your [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **SQL Editor**
4. Click **New Query**
5. Copy and paste the contents of `src/migrations/create_sync_config_table.sql`
6. Click **Run** (or press Cmd/Ctrl + Enter)

### Option B: Verify Migration Status

```bash
npm run migrate:sync-config
```

This will check if the table exists and guide you if it needs to be created.

## Step 2: Check GLPI Field Structure (1 minute)

Verify your GLPI API field structure matches the expected format:

```bash
npm run sync:glpi:test -- --max-tickets 1
```

Or check a specific ticket:

```bash
node src/scripts/check-glpi-fields.js --ticket-id 12345
```

This will show you the actual field names from your GLPI API. If they differ from the defaults, you'll need to adjust the mappings in `src/services/glpi-polling.service.js` (see `normalizeGLPITicket()` function).

## Step 3: Test the Sync (2 minutes)

Run a test sync with a small batch:

```bash
npm run sync:glpi:test -- --max-tickets 10 --batch-size 5
```

This will:
- Fetch up to 10 tickets from GLPI
- Process them in batches of 5
- Show you the results

Expected output:
```
✅ Sync completed:
   Total tickets fetched: 10
   Successfully synced: 10
   Failed: 0
   Duration: 2.34s
```

## Step 4: Run Full Sync

Once testing is successful, run a full sync:

```bash
npm run sync:glpi
```

Or with custom options:

```bash
npm run sync:glpi -- --since-minutes 60 --max-tickets 1000
```

## Step 5: Verify in Supabase

Check your `ticket_details` table in Supabase to verify tickets were synced:

```sql
SELECT 
  id, 
  name, 
  status_label, 
  updated_at 
FROM ticket_details 
ORDER BY updated_at DESC 
LIMIT 10;
```

## Troubleshooting

### Issue: "sync_config table not found"

**Solution**: Run the migration (Step 1)

### Issue: "No tickets found" or "Field mapping errors"

**Solution**: 
1. Run `node src/scripts/check-glpi-fields.js` to see your GLPI field structure
2. Compare with `normalizeGLPITicket()` in `src/services/glpi-polling.service.js`
3. Adjust field mappings if needed

### Issue: "Authentication failed"

**Solution**: Verify your environment variables:
- `GLPI_BASE_URL`
- `GLPI_APP_TOKEN`
- `GLPI_USER_TOKEN`

### Issue: "date_mod field not found"

**Solution**: 
- Field ID 19 is standard for `date_mod` in GLPI
- If your GLPI version uses a different field ID, update it in `fetchTicketsFromGLPI()` in `src/services/glpi-polling.service.js`

## Next Steps

1. ✅ Migration complete
2. ✅ Test sync successful
3. 🚀 Deploy to production
4. ⏰ Cron job will run automatically every 5 minutes (configured in `vercel.json`)

## Manual Testing via API

You can also test the sync via the API endpoint:

```bash
# Test sync
curl -X POST http://localhost:3000/api/glpi/sync \
  -H "Content-Type: application/json" \
  -d '{"maxTickets": 10, "batchSize": 5}'

# Check status
curl http://localhost:3000/api/glpi/sync
```

## Production Deployment

Once everything is working:

1. **Deploy to Vercel**: The cron job is already configured in `vercel.json`
2. **Monitor logs**: Check Vercel function logs for sync execution
3. **Set up alerts**: Monitor failed syncs in your logging system

The cron job will automatically run every 5 minutes and sync new/updated tickets from GLPI to Supabase.

## Need Help?

- Check `GLPI_SYNC_SETUP.md` for detailed documentation
- Review logs for specific error messages
- Verify GLPI API response format matches expected structure

