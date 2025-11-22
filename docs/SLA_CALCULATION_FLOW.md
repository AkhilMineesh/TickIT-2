# SLA Calculation Flow & Breach Handling

## 📅 Periodic Calculation Schedule

### Cron Job Schedule

- **Frequency**: Every 15 minutes (`*/15 * * * *`)
- **Endpoint**: `/api/sla/cron`
- **Configuration**: Defined in `vercel.json`

### What Happens Every 15 Minutes?

1. **Fetches All Active Tickets**

   - Gets all tickets that are NOT closed (status_id ≠ 6) and NOT solved (status_id ≠ 5)
   - Processes each ticket sequentially with a 100ms delay between tickets

2. **For Each Ticket, the System:**
   - Updates SLA tracking
   - Calculates elapsed time (total and business hours)
   - Checks deadlines
   - Updates status (pending → met/breached)
   - Sends alerts if thresholds are crossed

---

## 🔄 SLA Calculation Process

### Step 1: Initialization (When Ticket is Created)

When a new ticket is created:

1. **Find Matching SLA Definition**

   - Matches based on:
     - Priority (priority_id)
     - Urgency (urgency_id)
     - Impact (impact_id)
     - Category (itilcategory_id) - optional
     - Type (type_id) - optional

2. **Calculate Deadlines**

   - **Response Deadline**: `started_at + response_time` (in business hours)
   - **Resolution Deadline**: `started_at + resolution_time` (in business hours)
   - Business hours: Monday-Friday, 9 AM - 5 PM (configurable)

3. **Create Tracking Record**
   - Stores deadlines
   - Initializes status as "pending"
   - Sets time remaining

### Step 2: Periodic Updates (Every 15 Minutes)

For each active ticket:

#### A. Time Calculations

```javascript
// Total elapsed time (all hours)
time_elapsed = (now - started_at) / 60 minutes

// Business hours elapsed (only 9 AM - 5 PM, Mon-Fri)
business_time_elapsed = calculateBusinessHours(started_at, now)

// Time remaining
time_remaining_response = max(0, (response_deadline - now) / 60 minutes)
time_remaining_resolution = max(0, (resolution_deadline - now) / 60 minutes)
```

#### B. Status Updates

**Response Status:**

- **"pending"** → Ticket hasn't been responded to yet
- **"met"** → Ticket was responded to BEFORE the deadline
- **"breached"** → Either:
  - Deadline passed without response, OR
  - Ticket was responded to AFTER the deadline

**Resolution Status:**

- **"pending"** → Ticket hasn't been resolved yet
- **"met"** → Ticket was resolved BEFORE the deadline
- **"breached"** → Either:
  - Deadline passed without resolution, OR
  - Ticket was resolved AFTER the deadline

#### C. Status Detection Logic

**Response Detection:**

- If `status_id >= 2` (Processing, Planned, Pending, etc.) → Ticket has been responded to
- Sets `responded_at` timestamp
- Checks if response was before/after deadline

**Resolution Detection:**

- If `status_id === 5` (Solved) or `status_id === 6` (Closed) → Ticket is resolved
- Sets `resolved_at` timestamp
- Checks if resolution was before/after deadline

---

## 🚨 Alert System

### Alert Thresholds

Alerts are sent based on **percentage of time remaining**:

1. **Warning Alert** (20% remaining)

   - Example: For 5-minute SLA, warning at 1 minute remaining
   - Alert type: `"warning"`
   - Message: "Response SLA warning: X minutes remaining"

2. **Critical Alert** (10% remaining)

   - Example: For 5-minute SLA, critical at 30 seconds remaining
   - Alert type: `"critical"`
   - Message: "Response SLA critical: X minutes remaining"

3. **Breach Alert** (0% remaining - deadline passed)
   - Alert type: `"breached"`
   - Message: "Response SLA breached! Deadline was [timestamp]"

### Alert Deduplication

- **Prevents duplicate alerts**: Won't send the same alert type for the same ticket within 1 hour
- Checks for recent alerts before sending new ones

### Alert Storage

All alerts are stored in `sla_alerts` table with:

- `alert_type`: "warning", "critical", or "breached"
- `alert_category`: "response" or "resolution"
- `message`: Human-readable alert message
- `sent_at`: Timestamp when alert was created
- `metadata`: Additional context (JSON)

---

## ⚠️ What Happens When a Breach Occurs?

### 1. **Status Update**

- `response_status` or `resolution_status` changes from `"pending"` to `"breached"`
- This happens automatically during the next cron run (within 15 minutes)

### 2. **Alert Creation**

- A breach alert is created in the `sla_alerts` table
- Alert message: "Response SLA breached! Deadline was [deadline timestamp]"
- Alert is visible in the UI (SLA Status Card component)

### 3. **Time Tracking Continues**

- Even after breach, time tracking continues
- `time_remaining_response` becomes 0 (or negative, but stored as 0)
- `time_elapsed` continues to increase

### 4. **UI Display**

- **Red badge**: Shows "BREACHED" status
- **Progress bar**: Shows 0% or negative time remaining
- **Alert list**: Displays the breach alert with timestamp

### 5. **Future Actions** (Not Yet Implemented)

- Email notifications to assigned team
- Slack/Teams notifications
- Escalation to manager
- Dashboard alerts
- Reports on breach rates

---

## 📊 Example Timeline (5-Minute SLA)

### Timeline for a Test Ticket:

```
00:00 - Ticket Created
       ├─ Response Deadline: 00:05 (5 minutes)
       ├─ Resolution Deadline: 00:10 (10 minutes)
       └─ Status: pending/pending

00:04 - Warning Alert (1 minute remaining = 20%)
       └─ Alert: "Response SLA warning: 1 minutes remaining"

00:04:30 - Critical Alert (30 seconds remaining = 10%)
          └─ Alert: "Response SLA critical: 0.5 minutes remaining"

00:05 - BREACH OCCURS
       ├─ Response deadline passed
       ├─ Status: pending → breached
       └─ Alert: "Response SLA breached! Deadline was 00:05"

00:06 - Ticket Status Updated to "Processing"
       ├─ responded_at: 00:06
       └─ Status: breached (because response was AFTER deadline)

00:10 - Resolution Deadline Passes
       ├─ Resolution status: pending → breached
       └─ Alert: "Resolution SLA breached! Deadline was 00:10"

00:12 - Ticket Status Updated to "Solved"
       ├─ resolved_at: 00:12
       └─ Status: breached (because resolution was AFTER deadline)
```

---

## 🔍 Key Points

1. **Business Hours Only**: Deadlines only count business hours (9 AM - 5 PM, Mon-Fri)

   - If ticket created at 4:55 PM, deadline extends to next business day

2. **Real-Time Updates**:

   - Cron runs every 15 minutes
   - UI refreshes every 30 seconds (when viewing ticket details)
   - Manual processing via API: `POST /api/sla/process`

3. **Status is Permanent**:

   - Once status is "met" or "breached", it doesn't change back
   - Even if you update ticket status later, the SLA status reflects when it actually happened

4. **Alerts are Historical**:

   - All alerts are stored permanently
   - Can view alert history for any ticket
   - Useful for reporting and analysis

5. **No Automatic Actions** (Currently):
   - Breaches are tracked and displayed
   - No automatic escalations or notifications yet
   - This can be added in the future

---

## 🛠️ Manual Processing

You can manually trigger SLA processing:

```bash
# Process single ticket
POST /api/sla/process
Body: { "ticket_id": 123 }

# Process all tickets (same as cron)
POST /api/sla/cron
```

---

## 📈 Monitoring & Reporting

### Current Capabilities:

- View SLA status in ticket detail view
- See alerts for each ticket
- Track time remaining in real-time

### Future Enhancements (Not Yet Implemented):

- Dashboard with breach statistics
- Email notifications on breach
- Escalation workflows
- SLA compliance reports
- Team performance metrics
