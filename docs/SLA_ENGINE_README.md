# SLA Engine Documentation

A custom SLA (Service Level Agreement) engine that tracks time, checks deadlines, sends alerts, and stores results in Supabase.

## Features

✅ **Time Tracking**

- Tracks elapsed time for tickets
- Calculates business hours (excluding weekends/non-business hours)
- Monitors response and resolution deadlines

✅ **Deadline Checking**

- Automatically calculates deadlines based on SLA rules
- Supports business hours configuration
- Real-time deadline monitoring

✅ **Alert System**

- Warning alerts when approaching deadlines
- Critical alerts when time is running out
- Breach notifications when deadlines are missed
- Prevents duplicate alerts

✅ **Data Storage**

- Stores SLA definitions and rules
- Tracks SLA status per ticket
- Maintains alert history
- All data stored in Supabase

## Database Setup

1. **Run the migration SQL** in your Supabase SQL editor:

   ```sql
   -- File: supabase-migrations/001_create_sla_tables.sql
   ```

2. **Tables created:**

   - `sla_definitions` - SLA rules and configurations
   - `sla_tracking` - Per-ticket SLA tracking
   - `sla_alerts` - Alert history

3. **Default SLA definitions** are automatically created:
   - Standard SLA: 60min response, 480min resolution
   - High Priority SLA: 30min response, 240min resolution
   - Critical SLA: 15min response, 120min resolution

## Configuration

### Creating Custom SLA Definitions

You can create custom SLA definitions via Supabase SQL or the admin interface:

```sql
INSERT INTO sla_definitions (
  name,
  description,
  response_time,        -- minutes
  resolution_time,       -- minutes
  priority_min,
  priority_max,
  urgency_min,
  urgency_max,
  impact_min,
  impact_max,
  category_ids,         -- array of category IDs
  type_ids,             -- array of type IDs (1=Incident, 2=Request)
  business_hours_start, -- 24-hour format (default: 9)
  business_hours_end,   -- 24-hour format (default: 17)
  business_days,        -- array [1,2,3,4,5] = Mon-Fri
  warning_threshold,    -- percentage (default: 20)
  critical_threshold    -- percentage (default: 10)
) VALUES (
  'Custom SLA',
  'Description here',
  45,    -- 45 minutes response
  360,   -- 6 hours resolution
  3,     -- min priority
  5,     -- max priority
  3,     -- min urgency
  5,     -- max urgency
  3,     -- min impact
  5,     -- max impact
  ARRAY[1,2,3],  -- categories
  ARRAY[1],      -- incidents only
  9,     -- 9 AM
  17,    -- 5 PM
  ARRAY[1,2,3,4,5],  -- Mon-Fri
  20,    -- warn at 20%
  10     -- critical at 10%
);
```

## API Endpoints

### Process SLA for a Ticket

```bash
POST /api/sla/process
Content-Type: application/json

{
  "ticket_id": 123
}
```

### Process All Tickets

```bash
POST /api/sla/process
Content-Type: application/json

{
  "process_all": true
}
```

### Get SLA Status

```bash
GET /api/sla/process?ticket_id=123
```

### Cron Job (Automatic Processing)

```bash
POST /api/sla/cron
Authorization: Bearer YOUR_CRON_SECRET
```

## Automatic Integration

The SLA engine is **automatically integrated** with ticket creation and updates:

- ✅ **New tickets**: SLA tracking is initialized automatically
- ✅ **Ticket updates**: SLA status is recalculated automatically
- ✅ **Status changes**: Response/resolution times are tracked

## Scheduled Processing

The SLA engine runs automatically via cron job (configured in `vercel.json`):

- **Schedule**: Every 15 minutes
- **Endpoint**: `/api/sla/cron`
- **Action**: Processes all active tickets

### Manual Cron Setup (if not using Vercel)

If you're not using Vercel, set up an external cron service:

1. **cron-job.org** or similar service
2. **URL**: `https://your-domain.com/api/sla/cron`
3. **Method**: POST
4. **Headers**: `Authorization: Bearer YOUR_CRON_SECRET`
5. **Schedule**: Every 15 minutes (`*/15 * * * *`)

Set `CRON_SECRET` in your environment variables for security.

## Usage Examples

### Check SLA Status for a Ticket

```javascript
import { slaEngine } from "@/services/sla-engine.service";

const status = await slaEngine.getSlaStatus(ticketId);
console.log("Response deadline:", status.response_deadline);
console.log("Resolution deadline:", status.resolution_deadline);
console.log("Response status:", status.response_status); // pending, met, breached
console.log("Resolution status:", status.resolution_status);
```

### Get Alerts for a Ticket

```javascript
const alerts = await slaEngine.getTicketAlerts(ticketId);
alerts.forEach((alert) => {
  console.log(`${alert.alert_type}: ${alert.message}`);
});
```

### Manually Process a Ticket

```javascript
await slaEngine.processTicketSla(ticketId);
```

## SLA Status Values

- **pending**: Deadline not yet reached, ticket not completed
- **met**: Deadline met (completed before deadline)
- **breached**: Deadline missed

## Alert Types

- **warning**: Approaching deadline (below warning threshold)
- **critical**: Very close to deadline (below critical threshold)
- **breached**: Deadline has passed

## Alert Categories

- **response**: Alerts related to response time SLA
- **resolution**: Alerts related to resolution time SLA

## Business Hours

By default, SLAs only count time during:

- **Hours**: 9 AM - 5 PM
- **Days**: Monday - Friday

You can customize this per SLA definition.

## Environment Variables

No additional environment variables required - uses existing Supabase configuration:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CRON_SECRET` (optional, for cron endpoint security)

## Monitoring

Monitor SLA performance by querying the database:

```sql
-- Tickets with breached SLAs
SELECT t.id, t.name, st.response_status, st.resolution_status
FROM ticket_details t
JOIN sla_tracking st ON t.id = st.ticket_id
WHERE st.response_status = 'breached' OR st.resolution_status = 'breached';

-- Recent alerts
SELECT * FROM sla_alerts
ORDER BY sent_at DESC
LIMIT 50;

-- SLA performance summary
SELECT
  response_status,
  resolution_status,
  COUNT(*) as count
FROM sla_tracking
GROUP BY response_status, resolution_status;
```

## Troubleshooting

### SLA not initializing for new tickets

- Check that the ticket was created successfully
- Verify SLA definitions exist and are active
- Check server logs for errors

### Alerts not being sent

- Verify cron job is running
- Check `sla_alerts` table for alert records
- Alerts are logged but not emailed (email integration TODO)

### Deadlines seem incorrect

- Verify business hours configuration in SLA definition
- Check that `started_at` timestamp is correct
- Ensure timezone is handled correctly

## Future Enhancements

- [ ] Email notification integration
- [ ] Slack/Teams webhook integration
- [ ] Dashboard for SLA metrics
- [ ] SLA reporting and analytics
- [ ] Custom alert channels
- [ ] SLA escalation rules
