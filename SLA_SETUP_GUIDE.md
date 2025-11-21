# SLA Engine Setup Guide

## Step 1: Run Database Migration

1. **Open Supabase Dashboard**

   - Go to your Supabase project
   - Navigate to **SQL Editor**

2. **Run the Migration SQL**

   - Open the file: `supabase-migrations/001_create_sla_tables.sql`
   - Copy the entire SQL content
   - Paste it into the Supabase SQL Editor
   - Click **Run** or press `Ctrl+Enter`

3. **Verify Tables Created**
   - Go to **Table Editor** in Supabase
   - You should see these new tables:
     - `sla_definitions`
     - `sla_tracking`
     - `sla_alerts`

## Step 2: Test the Setup

Run the test script:

```bash
node src/scripts/test-sla-engine.js
```

This will:

- ✅ Check if SLA definitions exist
- ✅ Check if tickets exist
- ✅ Test SLA tracking
- ✅ Check for alerts

## Step 3: Test with a Real Ticket

### Option A: Create a New Ticket (Recommended)

1. Create a ticket through your app (chat, email, etc.)
2. The SLA engine will automatically initialize tracking
3. Check the tracking:
   ```bash
   # Get SLA status for ticket ID 123
   GET /api/sla/process?ticket_id=123
   ```

### Option B: Manually Process Existing Ticket

```bash
# Process SLA for ticket ID 123
POST /api/sla/process
Content-Type: application/json

{
  "ticket_id": 123
}
```

## Step 4: Verify Everything Works

### Check SLA Status via API

```bash
# Using curl
curl "http://localhost:3000/api/sla/process?ticket_id=123"

# Or in browser
http://localhost:3000/api/sla/process?ticket_id=123
```

### Check Database Directly

In Supabase SQL Editor:

```sql
-- Check SLA definitions
SELECT * FROM sla_definitions WHERE is_active = true;

-- Check SLA tracking for a ticket
SELECT * FROM sla_tracking WHERE ticket_id = 123;

-- Check alerts
SELECT * FROM sla_alerts WHERE ticket_id = 123 ORDER BY sent_at DESC;
```

## Step 5: Test Cron Job (Optional)

The cron job runs automatically every 15 minutes, but you can test it manually:

```bash
POST /api/sla/cron
Authorization: Bearer YOUR_CRON_SECRET
```

Or if you don't have CRON_SECRET set:

```bash
POST /api/sla/cron
```

## Troubleshooting

### "Table not found" Error

- ✅ Run the migration SQL in Supabase
- ✅ Check that you're using the correct Supabase project

### "No SLA definitions found"

- ✅ Check the migration ran successfully
- ✅ Verify default SLAs were inserted
- ✅ Check `is_active = true` in `sla_definitions` table

### "SLA tracking not initialized"

- ✅ Create a new ticket (auto-initializes)
- ✅ Or manually call: `POST /api/sla/process` with `ticket_id`

### API Endpoints Not Working

- ✅ Make sure Next.js server is running: `npm run dev`
- ✅ Check environment variables are set correctly
- ✅ Verify Supabase connection

## Quick Test Checklist

- [ ] Migration SQL executed in Supabase
- [ ] Tables created (`sla_definitions`, `sla_tracking`, `sla_alerts`)
- [ ] Default SLA definitions exist
- [ ] Test script runs without errors
- [ ] Can create tickets
- [ ] SLA tracking initializes for new tickets
- [ ] Can query SLA status via API
- [ ] Cron job configured (if using Vercel)

## Next Steps

Once everything is working:

1. **Monitor SLA Performance**

   - Check `sla_tracking` table regularly
   - Review alerts in `sla_alerts` table

2. **Customize SLA Rules**

   - Edit `sla_definitions` table
   - Create custom SLA rules based on your needs

3. **Set Up Notifications** (Future)
   - Integrate email alerts
   - Add Slack/Teams webhooks
