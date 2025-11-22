# GLPI Polling Sync Setup Guide

This document explains how to set up and configure the GLPI polling sync service that regularly polls the GLPI REST API and syncs ticket data to Supabase.

## Overview

The GLPI polling service:
- Polls GLPI REST API every 5 minutes (configurable)
- Fetches new and updated tickets using `date_mod` filter
- Handles pagination automatically
- Normalizes GLPI ticket data to Supabase schema
- Upserts tickets to `ticket_details` table
- Tracks last sync time to avoid duplicates
- Provides comprehensive logging and error handling

## Prerequisites

1. **Environment Variables** (in `.env.local` or Vercel):
   ```env
   GLPI_BASE_URL=https://your-glpi-instance.com
   GLPI_APP_TOKEN=your_app_token
   GLPI_USER_TOKEN=your_user_token
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

2. **Supabase Database**:
   - `ticket_details` table must exist with proper schema
   - `sync_config` table for tracking last sync time (run migration below)

## Setup Steps

### 1. Create Sync Config Table

Run the migration SQL in your Supabase SQL editor:

```sql
-- See: src/migrations/create_sync_config_table.sql
```

Or manually create the table:

```sql
CREATE TABLE IF NOT EXISTS sync_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sync_config_key ON sync_config(key);
```

### 2. Verify Cron Configuration

The cron job is configured in `vercel.json`:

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

This runs every 5 minutes. Adjust the schedule as needed:
- `*/5 * * * *` - Every 5 minutes
- `*/10 * * * *` - Every 10 minutes
- `0 * * * *` - Every hour
- `0 */6 * * *` - Every 6 hours

### 3. Test the Sync

#### Manual Test via API

```bash
# Test sync endpoint
curl -X POST http://localhost:3000/api/glpi/sync

# With custom options
curl -X POST http://localhost:3000/api/glpi/sync \
  -H "Content-Type: application/json" \
  -d '{
    "sinceMinutes": 60,
    "maxTickets": 500,
    "batchSize": 50
  }'
```

#### Check Sync Status

```bash
curl http://localhost:3000/api/glpi/sync
```

## How It Works

### 1. Authentication

The service uses the existing GLPI API client (`src/lib/glpi.js`) which handles:
- Session initialization with app token and user token
- Session token management
- Automatic session refresh

### 2. Fetching Tickets

The service uses GLPI's search API with criteria:
- **Field 19**: `date_mod` (modification date)
- **Search Type**: `morethan` (tickets modified after timestamp)
- **Pagination**: Uses `range` parameter (e.g., "0-99")

**Note**: Field ID 19 is the standard `date_mod` field. If your GLPI version uses different field IDs, adjust in `src/services/glpi-polling.service.js`:

```javascript
const searchCriteria = [
  {
    field: 19, // Adjust this if needed
    searchtype: "morethan",
    value: unixTimestamp,
  },
];
```

### 3. Data Normalization

GLPI ticket data is normalized to match your Supabase `ticket_details` schema. The mapping handles:
- Different GLPI field name variations
- Unix timestamp conversion
- Missing/null value handling

**Important**: Review and adjust field mappings in `normalizeGLPITicket()` based on your actual GLPI API response structure.

### 4. Upsert to Supabase

Tickets are upserted using Supabase's `upsert()` method with `onConflict: "id"`. This means:
- New tickets are inserted
- Existing tickets are updated
- No duplicates are created

### 5. Last Sync Time Tracking

The service tracks the last successful sync time in:
1. **Primary**: `sync_config` table in Supabase
2. **Fallback**: `GLPI_LAST_SYNC` environment variable
3. **Default**: Last 1 hour (for initial sync)

## Configuration Options

### API Route Options

When calling the sync endpoint, you can pass:

```json
{
  "sinceMinutes": 60,      // Override: sync from last N minutes
  "maxTickets": 1000,      // Maximum tickets per sync run
  "batchSize": 100         // Tickets per GLPI API call
}
```

### Service Configuration

Edit `src/services/glpi-polling.service.js` to adjust:

- `syncConfigTable`: Table name for sync config (default: "sync_config")
- `syncConfigKey`: Key for last sync time (default: "glpi_last_sync")
- Field mappings in `normalizeGLPITicket()`
- GLPI search criteria in `fetchTicketsFromGLPI()`

## Monitoring

### Logs

The service provides comprehensive logging:
- `🚀` - Service start
- `📅` - Sync time tracking
- `🔍` - Fetching tickets
- `📡` - API requests
- `📦` - Received tickets
- `🔄` - Syncing progress
- `✅` - Success
- `❌` - Errors
- `⚠️` - Warnings

### Check Sync Status

```bash
# Get sync status
curl http://localhost:3000/api/glpi/sync
```

Response includes:
- Last sync time
- Service status
- Usage information

### View Sync Results

The sync endpoint returns detailed results:

```json
{
  "success": true,
  "total": 150,
  "synced": [...],
  "failed": [...],
  "summary": {
    "total": 150,
    "synced": 148,
    "failed": 2,
    "success_rate": "98.7%"
  },
  "duration": "12.34s"
}
```

## Troubleshooting

### Issue: No tickets syncing

1. **Check GLPI authentication**:
   - Verify `GLPI_APP_TOKEN` and `GLPI_USER_TOKEN` are correct
   - Check GLPI API logs for authentication errors

2. **Check date_mod field**:
   - Verify field ID 19 is correct for your GLPI version
   - Test GLPI search API manually

3. **Check last sync time**:
   - Query `sync_config` table: `SELECT * FROM sync_config WHERE key = 'glpi_last_sync'`
   - Reset if needed: `DELETE FROM sync_config WHERE key = 'glpi_last_sync'`

### Issue: Field mapping errors

1. **Inspect GLPI API response**:
   - Add logging in `normalizeGLPITicket()` to see actual field names
   - Adjust mappings based on your GLPI version

2. **Check Supabase schema**:
   - Verify `ticket_details` table has all required fields
   - Check for type mismatches

### Issue: Pagination not working

1. **Check GLPI API response format**:
   - GLPI versions return different formats
   - Adjust parsing in `fetchTicketsFromGLPI()` based on your version

2. **Verify range parameter**:
   - GLPI uses "start-end" format (e.g., "0-99")
   - Check if your GLPI version supports this

### Issue: Cron not running

1. **Verify Vercel cron configuration**:
   - Check `vercel.json` syntax
   - Ensure cron is enabled in Vercel dashboard

2. **Check Vercel logs**:
   - View function logs in Vercel dashboard
   - Look for cron execution errors

## Manual Sync Script

You can also run sync manually using the script:

```bash
# Sync from last hour
node src/scripts/sync-glpi-tickets.js

# Sync specific ticket
node src/scripts/sync-glpi-tickets.js --ticket-id 12345

# Sync from specific date
node src/scripts/sync-glpi-tickets.js --since "2024-01-01T00:00:00Z"
```

**Note**: The existing script uses the old sync service. Update it to use `glpiPollingService` if needed.

## Performance Considerations

- **Batch Size**: Larger batches = fewer API calls but more memory
- **Max Tickets**: Limit per run to prevent timeouts
- **Sync Frequency**: Balance between freshness and API load
- **Pagination**: GLPI API may have rate limits

## Security Notes

- Service role key has full database access - keep it secure
- GLPI tokens should be stored as environment variables
- Never commit credentials to version control
- Use Vercel environment variables for production

## Next Steps

1. Run the migration to create `sync_config` table
2. Test the sync endpoint manually
3. Verify tickets are syncing correctly
4. Monitor logs for any issues
5. Adjust field mappings if needed
6. Deploy to production and verify cron execution

## Support

For issues or questions:
1. Check logs for error messages
2. Verify GLPI API response format
3. Test with manual API calls
4. Review Supabase table schema
5. Check Vercel function logs

