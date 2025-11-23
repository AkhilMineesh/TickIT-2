# SLA Test Mode Guide - 24/7 Testing

This guide explains how to enable 24/7 SLA testing mode (including weekends) for testing purposes.

## Quick Start

### Option 1: Using the Script (Recommended)

```bash
# Enable 24/7 test mode (including weekends)
node src/scripts/toggle-sla-test-mode.js test

# Restore production mode (Mon-Fri, 9-5)
node src/scripts/toggle-sla-test-mode.js prod
```

### Option 2: Using SQL Migration

Run the SQL migration in your Supabase SQL editor:

```sql
-- File: supabase-migrations/003_enable_24_7_sla_for_testing.sql
```

## What Changes?

### Test Mode (24/7)

- **Business Days**: All days (Monday through Sunday) - `[1,2,3,4,5,6,7]`
- **Business Hours**: 0:00 - 24:00 (24/7, all hours)
- **Effect**: SLA time counts continuously, including weekends and all hours

### Production Mode (Default)

- **Business Days**: Monday-Friday only - `[1,2,3,4,5]`
- **Business Hours**: 9:00 - 17:00 (9 AM to 5 PM)
- **Effect**: SLA time only counts during business hours on weekdays

## Important Notes

⚠️ **Existing Tickets**: Tickets that were created before switching modes will keep their original deadlines. Only **new tickets** will use the updated schedule.

⚠️ **Testing**: After enabling test mode, create a new ticket to see the 24/7 behavior.

## Verification

After running the script, verify the changes:

```sql
SELECT
  name,
  business_days,
  business_hours_start,
  business_hours_end,
  description
FROM sla_definitions
WHERE is_active = true;
```

You should see:

- `business_days`: `[1,2,3,4,5,6,7]` (test mode) or `[1,2,3,4,5]` (prod mode)
- `business_hours_start`: `0` (test mode) or `9` (prod mode)
- `business_hours_end`: `24` (test mode) or `17` (prod mode)

## How It Works

### Business Hours Logic

The SLA engine checks:

```javascript
hour >= businessHoursStart && hour < businessHoursEnd;
```

- With `businessHoursEnd = 24`, hours 0-23 are all included (24/7)
- With `businessDays = [1,2,3,4,5,6,7]`, all days of the week are included

### Example Timeline

**Test Mode (24/7):**

```
Ticket created: Saturday 2:00 AM
Response deadline: Saturday 2:05 AM (5 minutes later, counts all time)
```

**Production Mode (Mon-Fri, 9-5):**

```
Ticket created: Saturday 2:00 AM
Response deadline: Monday 9:05 AM (skips weekend, starts Monday 9 AM)
```

## Troubleshooting

### SLA still using old schedule?

1. **Check if you're looking at an old ticket** - Only new tickets use the updated schedule
2. **Verify the update worked** - Run the verification SQL above
3. **Check if SLA definitions are active** - Ensure `is_active = true`

### Want to test with existing tickets?

You'll need to manually reprocess existing tickets:

```bash
# Process a specific ticket
POST /api/sla/process
Body: { "ticket_id": 123 }

# Or process all tickets
POST /api/sla/process
Body: { "process_all": true }
```

Note: Even after reprocessing, existing tickets may have deadlines calculated from their original creation time. For true 24/7 testing, create new tickets.

## Reverting to Production

When done testing, restore production mode:

```bash
node src/scripts/toggle-sla-test-mode.js prod
```

This will restore:

- Business days: Monday-Friday only
- Business hours: 9 AM - 5 PM
