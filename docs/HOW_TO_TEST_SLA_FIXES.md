# How to Test SLA Calculation Fixes

## Method 1: Run the Complete Test Script (Recommended)

This tests the entire SLA lifecycle with a real ticket:

```bash
cd C:\HackOps\TickIT
node src/scripts/test-sla-complete.js
```

**What it does:**

- Finds an existing ticket
- Initializes SLA tracking
- Verifies time calculations
- Checks deadline calculations
- Tests status updates
- Verifies alert system

## Method 2: Test via API (Quick Check)

### Step 1: Start your development server

```bash
cd C:\HackOps\TickIT
npm run dev
```

### Step 2: Process a ticket's SLA

Open a new terminal and run:

```bash
# Replace 123 with an actual ticket ID
curl -X POST http://localhost:3000/api/sla/process \
  -H "Content-Type: application/json" \
  -d "{\"ticket_id\": 123}"
```

Or use PowerShell:

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/sla/process" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"ticket_id": 123}'
```

### Step 3: Get SLA Status

```bash
curl http://localhost:3000/api/sla/process?ticket_id=123
```

## Method 3: Check in the UI

1. **Start your dev server:**

   ```bash
   npm run dev
   ```

2. **Open a ticket detail page** in your browser
   - Navigate to a ticket that has SLA tracking
   - Look for the SLA Status Card component
   - Verify:
     - Time remaining is calculated correctly
     - Deadlines are accurate
     - Status shows correctly (pending/met/breached)

## Method 4: Manual Database Check

1. **Check SLA tracking for a ticket:**

   ```sql
   SELECT
     t.id as ticket_id,
     t.name,
     t.created_at,
     st.started_at,
     st.response_deadline,
     st.resolution_deadline,
     st.time_remaining_response,
     st.time_remaining_resolution,
     st.response_status,
     st.resolution_status,
     st.business_time_elapsed
   FROM ticket_details t
   JOIN sla_tracking st ON t.id = st.ticket_id
   WHERE t.id = 123; -- Replace with your ticket ID
   ```

2. **Verify calculations:**
   - `time_remaining_response` should match business hours between now and `response_deadline`
   - `time_remaining_resolution` should match business hours between now and `resolution_deadline`
   - Deadlines should account for business hours only (9 AM - 5 PM, Mon-Fri)

## What to Look For (Signs the Fix Worked)

✅ **Correct behavior:**

- Time remaining decreases only during business hours
- Deadlines correctly skip weekends
- Tickets created outside business hours get deadlines on next business day
- Time remaining matches the actual business hours until deadline

❌ **Old buggy behavior (should be fixed):**

- Time remaining showing incorrect values
- Deadlines calculated incorrectly for tickets created outside business hours
- Weekend hours being counted
- Time remaining not matching actual business hours

## Quick Verification Test

1. Create or find a ticket created **outside business hours** (e.g., 8 PM on Monday)
2. Process its SLA: `POST /api/sla/process` with the ticket ID
3. Check the response deadline - it should be on the **next business day** (Tuesday 9 AM + SLA time)
4. Check time remaining - it should show the **full SLA time**, not the time until next business day

## Need Help?

If you see incorrect calculations:

1. Check the console logs for any errors
2. Verify your SLA definitions in the database
3. Check that business hours are configured correctly (9 AM - 5 PM, Mon-Fri)
4. Ensure the ticket has the correct priority/urgency/impact to match an SLA definition
