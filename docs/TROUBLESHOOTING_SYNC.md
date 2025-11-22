# Troubleshooting: "No Tickets to Sync"

## Problem

You created a ticket in GLPI but when you run `npm run sync:glpi`, it says "no tickets to sync".

## Why This Happens

The sync system only fetches tickets that were **modified** (`date_mod`) **after** the last sync time. If:

- A ticket was created before the last sync ran
- The ticket hasn't been modified since the last sync
- The last sync time is in the future (timezone issues)

Then the ticket won't be found.

## Solutions

### Solution 1: Reset Last Sync Time (Recommended for Testing)

Reset the sync time to force a full sync:

**In Supabase SQL Editor:**

```sql
DELETE FROM sync_config WHERE key = 'glpi_last_sync';
```

Then run:

```bash
npm run sync:glpi
```

This will sync all tickets modified in the last hour (default fallback).

### Solution 2: Use a Longer Time Window

Sync tickets from a longer time period:

```bash
# Sync tickets from last 24 hours
npm run sync:glpi:test -- --since-minutes 1440 --max-tickets 50

# Sync tickets from last 7 days
npm run sync:glpi:test -- --since-minutes 10080 --max-tickets 100
```

### Solution 3: Check What Tickets Exist in GLPI

First, verify the ticket exists and when it was created:

```bash
# Check GLPI field structure (will show recent tickets)
node src/scripts/check-glpi-fields.js
```

This will show you:

- Recent tickets in GLPI
- Their creation/modification dates
- Field structure

### Solution 4: Sync a Specific Ticket

If you know the ticket ID:

```bash
# Test with a specific ticket ID
node -e "
import('./src/services/glpi-polling.service.js').then(({ glpiPollingService }) => {
  import('./src/lib/glpi.js').then(({ glpi }) => {
    glpi.getTicket(YOUR_TICKET_ID).then(ticket => {
      console.log('Ticket:', ticket);
      glpiPollingService.syncSingleTicket(ticket).then(result => {
        console.log('Sync result:', result);
      });
    });
  });
});
"
```

Or use the API endpoint:

```bash
curl -X POST http://localhost:3000/api/glpi/sync \
  -H "Content-Type: application/json" \
  -d '{"ticket_id": YOUR_TICKET_ID}'
```

## Understanding the Sync Logic

The sync uses:

- **Field 19** = `date_mod` (modification date)
- **Filter**: `morethan` (tickets modified AFTER timestamp)
- **Timestamp**: Last sync time (or default: 1 hour ago)

So it only finds tickets that were **modified** after the last sync.

## Common Issues

### Issue 1: Ticket Created Before Last Sync

**Symptom**: New ticket not found
**Cause**: Ticket was created, then sync ran, then you check
**Fix**: Reset last sync time or use longer time window

### Issue 2: Ticket Not Modified

**Symptom**: Ticket exists but not syncing
**Cause**: Sync looks for `date_mod`, not `date_creation`
**Fix**: Modify the ticket in GLPI (add a comment, change status, etc.)

### Issue 3: Timezone Issues

**Symptom**: Tickets not found even with long time window
**Cause**: Timezone mismatch between GLPI and sync time
**Fix**: Check timezone settings, use explicit time windows

## Debugging Steps

1. **Check last sync time:**

   ```sql
   SELECT * FROM sync_config WHERE key = 'glpi_last_sync';
   ```

2. **Check ticket in GLPI:**

   - Log into GLPI
   - Find your ticket
   - Note the creation date and last modification date

3. **Compare times:**

   - Last sync time should be BEFORE ticket creation/modification
   - If not, reset the sync time

4. **Test with time window:**

   ```bash
   npm run sync:glpi:test -- --since-minutes 1440
   ```

5. **Check sync logs:**
   - Look for the timestamp being used
   - Verify it's correct

## Quick Fix Script

Create a script to reset and sync:

```bash
# reset-and-sync.sh
echo "Resetting last sync time..."
# Run SQL: DELETE FROM sync_config WHERE key = 'glpi_last_sync';
echo "Running sync with 24-hour window..."
npm run sync:glpi:test -- --since-minutes 1440 --max-tickets 100
```

## Prevention

To avoid this issue:

1. **Run sync regularly** - Don't let too much time pass between syncs
2. **Use cron in production** - Automatic syncs prevent this
3. **Monitor sync logs** - Check that syncs are finding tickets
4. **Set up alerts** - Get notified if sync finds 0 tickets unexpectedly

## Alternative: Sync All Tickets

If you want to sync ALL tickets (not just recent ones), you can modify the search criteria to not use `date_mod` filter, but this is not recommended for regular use as it will sync everything every time.
