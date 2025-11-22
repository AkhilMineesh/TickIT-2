# How to Verify GLPI Sync is Working

## Quick Verification Steps

### 1. Check Sync Status (30 seconds)

```bash
npm run migrate:sync-config
```

This will show:

- ✅ If `sync_config` table exists
- ✅ Last sync time (if any syncs have run)
- ⚠️ SQL to run if table doesn't exist

### 2. Test Sync with Small Batch (1-2 minutes)

```bash
npm run sync:glpi:test -- --max-tickets 5
```

This will:

- Fetch 5 tickets from GLPI
- Show sync progress
- Display results (synced/failed counts)
- Show any errors

**Expected output:**

```
✅ Sync completed:
   Total tickets fetched: 5
   Successfully synced: 5
   Failed: 0
   Duration: 2.34s
```

### 3. Check Tickets in Supabase (1 minute)

Run this SQL in Supabase SQL Editor:

```sql
-- Check recently synced tickets
SELECT
  id,
  name,
  status_label,
  updated_at,
  created_at
FROM ticket_details
ORDER BY updated_at DESC
LIMIT 10;
```

You should see:

- Tickets with recent `updated_at` timestamps
- Proper field mappings (status_label, etc.)

### 4. Check Sync Config (30 seconds)

```sql
-- Check last sync time
SELECT * FROM sync_config WHERE key = 'glpi_last_sync';
```

Should show:

- `key`: 'glpi_last_sync'
- `value`: ISO timestamp of last sync
- `updated_at`: When it was last updated

### 5. Test API Endpoint (if running dev server)

```bash
# Start dev server (in another terminal)
npm run dev

# Test sync endpoint
curl -X POST http://localhost:3000/api/glpi/sync \
  -H "Content-Type: application/json" \
  -d '{"maxTickets": 5}'

# Check status
curl http://localhost:3000/api/glpi/sync
```

## Detailed Verification

### A. Check GLPI Connection

```bash
node src/scripts/check-glpi-fields.js
```

This will:

- Test GLPI API connection
- Show sample ticket structure
- Help verify field mappings

### B. Run Full Sync Test

```bash
npm run sync:glpi:test -- --since-minutes 60 --max-tickets 50
```

This syncs tickets from the last hour (up to 50 tickets).

### C. Check for Errors

Look for these in the output:

- ❌ Authentication errors → Check GLPI tokens
- ❌ Field mapping errors → Check GLPI field structure
- ❌ Supabase errors → Check database connection
- ❌ No tickets found → Check date_mod filter

## What Success Looks Like

✅ **Environment variables loaded**

```
[dotenv@17.2.3] injecting env (13) from .env.local
```

✅ **Supabase connection working**

```
✅ sync_config table already exists!
```

✅ **GLPI connection working**

```
✅ GLPI session initialized
📦 Received X tickets from GLPI
```

✅ **Tickets syncing**

```
✅ Synced ticket 12345
✅ Sync completed:
   Total: 10
   Synced: 10
   Failed: 0
```

✅ **Database updated**

- Tickets appear in `ticket_details` table
- `sync_config` shows updated timestamp

## Troubleshooting

### Issue: "No tickets found"

**Check:**

1. Are there tickets updated since last sync time?
2. Is the `date_mod` field ID correct (default: 19)?
3. Try: `npm run sync:glpi:test -- --since-minutes 1440` (last 24 hours)

### Issue: "Field mapping errors"

**Check:**

1. Run: `node src/scripts/check-glpi-fields.js`
2. Compare with `normalizeGLPITicket()` in `glpi-polling.service.js`
3. Adjust field mappings if needed

### Issue: "Authentication failed"

**Check:**

1. Verify GLPI tokens in `.env.local`
2. Test GLPI connection: `node src/scripts/check-glpi-fields.js`

### Issue: "Supabase errors"

**Check:**

1. Verify Supabase URL and service role key
2. Check `ticket_details` table schema matches expected fields
3. Verify `sync_config` table exists

## Production Verification

Once deployed to Vercel:

1. **Check Vercel Function Logs**

   - Go to Vercel Dashboard
   - Navigate to your project
   - Check Function Logs for `/api/glpi/sync`

2. **Verify Cron Execution**

   - Check logs every 5 minutes (cron schedule)
   - Look for sync execution entries

3. **Monitor Sync Status**
   ```sql
   -- Check sync frequency
   SELECT
     value as last_sync,
     updated_at,
     NOW() - updated_at::timestamp as time_since_sync
   FROM sync_config
   WHERE key = 'glpi_last_sync';
   ```

## Quick Health Check Script

Create a simple health check:

```bash
# Check all components
echo "🔍 Health Check..."
echo ""
echo "1. Environment variables:"
node -e "console.log('  GLPI_BASE_URL:', process.env.GLPI_BASE_URL ? '✅' : '❌')"
node -e "console.log('  SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅' : '❌')"
echo ""
echo "2. Testing sync status..."
npm run migrate:sync-config
```

## Next Steps After Verification

Once verified:

1. ✅ Run full sync: `npm run sync:glpi`
2. ✅ Deploy to production
3. ✅ Monitor Vercel logs
4. ✅ Set up alerts for failed syncs
