# SLA Engine Complete Verification Guide

This guide helps you verify that the entire SLA process is working correctly.

## Quick Test

Run the comprehensive test script:

```bash
cd C:\HackOps\TickIT
node src/scripts/test-sla-complete.js
```

This will test:

- ✅ Database setup
- ✅ Ticket creation
- ✅ SLA initialization
- ✅ Time tracking
- ✅ Deadline calculations
- ✅ Status updates
- ✅ Alert system
- ✅ API endpoints
- ✅ Cron job
- ✅ Data integrity

## Manual Verification Steps

### Step 1: Database Verification

1. **Check Tables Exist**

   ```sql
   -- In Supabase SQL Editor
   SELECT table_name
   FROM information_schema.tables
   WHERE table_schema = 'public'
   AND table_name IN ('sla_definitions', 'sla_tracking', 'sla_alerts');
   ```

2. **Check SLA Definitions**
   ```sql
   SELECT * FROM sla_definitions WHERE is_active = true;
   ```
   Should show at least 3 default SLA definitions.

### Step 2: Create a Test Ticket

1. **Via Your App**

   - Create a ticket through chat/email interface
   - Note the ticket ID

2. **Or Directly in Database**
   ```sql
   INSERT INTO ticket_details (
     name, content, status_id, priority_id, urgency_id, impact_id,
     itilcategory_id, type_id, requesttypes_id, _users_requester_id
   ) VALUES (
     'SLA Test Ticket', 'Testing SLA tracking', 1, 3, 3, 3,
     12, 1, 7, 'test@example.com'
   ) RETURNING id;
   ```

### Step 3: Verify SLA Initialization

1. **Check if SLA Tracking was Created**

   ```sql
   SELECT * FROM sla_tracking
   WHERE ticket_id = YOUR_TICKET_ID;
   ```

2. **Or via API**

   ```bash
   GET http://localhost:3000/api/sla/process?ticket_id=YOUR_TICKET_ID
   ```

3. **Expected Results:**
   - ✅ `sla_definition_id` should be set
   - ✅ `started_at` should be current timestamp
   - ✅ `response_deadline` should be calculated
   - ✅ `resolution_deadline` should be calculated
   - ✅ `response_status` should be "pending"
   - ✅ `resolution_status` should be "pending"

### Step 4: Verify Time Tracking

1. **Check Time Calculations**

   ```sql
   SELECT
     ticket_id,
     time_elapsed,
     business_time_elapsed,
     time_remaining_response,
     time_remaining_resolution,
     last_checked_at
   FROM sla_tracking
   WHERE ticket_id = YOUR_TICKET_ID;
   ```

2. **Expected:**
   - ✅ `time_elapsed` increases over time
   - ✅ `business_time_elapsed` only counts business hours
   - ✅ `time_remaining_response` decreases over time
   - ✅ `time_remaining_resolution` decreases over time
   - ✅ `last_checked_at` updates when processed

### Step 5: Test Status Updates

1. **Update Ticket Status**

   ```sql
   UPDATE ticket_details
   SET status_id = 2  -- Processing
   WHERE id = YOUR_TICKET_ID;
   ```

2. **Process SLA**

   ```bash
   POST http://localhost:3000/api/sla/process
   Content-Type: application/json

   { "ticket_id": YOUR_TICKET_ID }
   ```

3. **Check Response Status**

   ```sql
   SELECT response_status, responded_at
   FROM sla_tracking
   WHERE ticket_id = YOUR_TICKET_ID;
   ```

   - Should show `responded_at` timestamp
   - `response_status` should be "met" or "breached"

4. **Test Resolution**
   ```sql
   UPDATE ticket_details
   SET status_id = 5  -- Solved
   WHERE id = YOUR_TICKET_ID;
   ```
   Then process SLA again and check `resolution_status`.

### Step 6: Test Alert Generation

Alerts are generated when:

- 20% of time remaining (warning)
- 10% of time remaining (critical)
- Deadline breached

1. **Check for Alerts**

   ```sql
   SELECT * FROM sla_alerts
   WHERE ticket_id = YOUR_TICKET_ID
   ORDER BY sent_at DESC;
   ```

2. **Manually Trigger Alert** (for testing)
   - Create a ticket with very short SLA times
   - Or modify deadline to be in the past
   - Process SLA to generate alerts

### Step 7: Test API Endpoints

1. **Get SLA Status**

   ```bash
   curl "http://localhost:3000/api/sla/process?ticket_id=YOUR_TICKET_ID"
   ```

2. **Process SLA**

   ```bash
   curl -X POST "http://localhost:3000/api/sla/process" \
     -H "Content-Type: application/json" \
     -d '{"ticket_id": YOUR_TICKET_ID}'
   ```

3. **Process All Tickets**

   ```bash
   curl -X POST "http://localhost:3000/api/sla/process" \
     -H "Content-Type: application/json" \
     -d '{"process_all": true}'
   ```

4. **Test Cron Endpoint**
   ```bash
   curl -X POST "http://localhost:3000/api/sla/cron" \
     -H "Authorization: Bearer YOUR_CRON_SECRET"
   ```

### Step 8: Verify UI Display

1. **Open Ticket Detail View**

   - Navigate to any ticket in your app
   - Look for the "SLA Status" card in the sidebar

2. **What to Check:**
   - ✅ SLA Status card appears
   - ✅ Shows response and resolution progress bars
   - ✅ Displays time remaining
   - ✅ Shows deadlines
   - ✅ Status badges are correct
   - ✅ Alerts appear if any exist
   - ✅ Auto-refreshes every 30 seconds

### Step 9: Test Cron Job

1. **If Using Vercel:**

   - Check Vercel dashboard → Cron Jobs
   - Should show `/api/sla/cron` running every 15 minutes

2. **If Using External Cron:**

   - Check your cron service (cron-job.org, etc.)
   - Verify it's calling the endpoint

3. **Manual Test:**
   ```bash
   POST http://localhost:3000/api/sla/cron
   ```

### Step 10: Monitor Over Time

1. **Watch a Ticket Over Time**

   - Create a ticket
   - Check SLA status immediately
   - Wait 5-10 minutes
   - Check again - time should have decreased
   - Update ticket status
   - Check SLA status - should reflect changes

2. **Check Alert Generation**
   - Create ticket with short SLA (or modify existing)
   - Wait for thresholds to be reached
   - Check `sla_alerts` table for new alerts

## Common Issues & Solutions

### Issue: SLA tracking not initializing

**Check:**

- ✅ Migration SQL was run
- ✅ SLA definitions exist and are active
- ✅ Ticket was created successfully
- ✅ API endpoint is accessible

**Solution:**

```bash
# Manually initialize
POST /api/sla/process
{ "ticket_id": YOUR_TICKET_ID }
```

### Issue: Time not updating

**Check:**

- ✅ Cron job is running
- ✅ `last_checked_at` is updating
- ✅ Business hours calculation is correct

**Solution:**

```bash
# Manually process
POST /api/sla/process
{ "ticket_id": YOUR_TICKET_ID }
```

### Issue: Deadlines seem wrong

**Check:**

- ✅ Business hours configuration in SLA definition
- ✅ Timezone settings
- ✅ `started_at` timestamp is correct

**Solution:**
Verify SLA definition business hours:

```sql
SELECT name, business_hours_start, business_hours_end, business_days
FROM sla_definitions;
```

### Issue: Alerts not generating

**Check:**

- ✅ Thresholds are configured
- ✅ Time remaining is below thresholds
- ✅ Alert wasn't sent recently (duplicate prevention)

**Solution:**
Check alert thresholds:

```sql
SELECT name, warning_threshold, critical_threshold
FROM sla_definitions;
```

## Success Criteria

Your SLA engine is working correctly if:

- ✅ All database tables exist
- ✅ New tickets automatically get SLA tracking
- ✅ Time tracking updates correctly
- ✅ Deadlines are calculated accurately
- ✅ Status updates reflect ticket changes
- ✅ Alerts are generated at thresholds
- ✅ API endpoints respond correctly
- ✅ Cron job processes tickets
- ✅ UI displays SLA information
- ✅ Data integrity is maintained

## Performance Monitoring

Monitor SLA performance:

```sql
-- SLA Performance Summary
SELECT
  response_status,
  resolution_status,
  COUNT(*) as count
FROM sla_tracking
GROUP BY response_status, resolution_status;

-- Breached SLAs
SELECT
  t.id,
  t.name,
  st.response_status,
  st.resolution_status,
  st.response_deadline,
  st.resolution_deadline
FROM ticket_details t
JOIN sla_tracking st ON t.id = st.ticket_id
WHERE st.response_status = 'breached'
   OR st.resolution_status = 'breached';

-- Recent Alerts
SELECT
  ticket_id,
  alert_type,
  alert_category,
  message,
  sent_at
FROM sla_alerts
ORDER BY sent_at DESC
LIMIT 20;
```

## Next Steps

Once verified:

1. **Monitor Production**

   - Set up alerts for breached SLAs
   - Review SLA performance regularly

2. **Customize SLAs**

   - Adjust SLA definitions based on your needs
   - Create category-specific SLAs

3. **Enhance Notifications**

   - Integrate email alerts
   - Add Slack/Teams webhooks

4. **Create Dashboards**
   - Build SLA metrics dashboard
   - Track SLA compliance rates

