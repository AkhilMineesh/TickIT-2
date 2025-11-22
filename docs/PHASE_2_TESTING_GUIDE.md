# Phase 2 Testing Guide

## Prerequisites

Before testing Phase 2, you need to:

1. **Run the database migrations** (Phase 1)

   - ✅ `005_add_team_membership_to_users.sql`
   - ✅ `006_create_resolution_forms_table.sql`
   - ✅ `007_add_escalation_tracking.sql`

2. **Set up team assignments for users**

## Step 1: Set Up Team Assignments

### Option A: Using SQL (Recommended)

Run these SQL commands in Supabase SQL Editor:

```sql
-- Assign users to Software Team (team_id = 2)
UPDATE users
SET team_id = 2, is_available = true
WHERE email IN ('member1@company.com', 'member2@company.com');

-- Set team head for Software Team
UPDATE users
SET team_id = 2, is_team_head = true, is_available = true
WHERE email = 'teamhead@company.com';

-- Assign users to Network Team (team_id = 1)
UPDATE users
SET team_id = 1, is_available = true
WHERE email IN ('network1@company.com', 'network2@company.com');

-- Assign users to Hardware Team (team_id = 3)
UPDATE users
SET team_id = 3, is_available = true
WHERE email IN ('hardware1@company.com', 'hardware2@company.com');
```

**Team IDs:**

- `1` = Network Team
- `2` = Software Team
- `3` = Hardware Team

### Option B: Check Current Users

Run the setup script to see current users:

```bash
node src/scripts/setup-test-users.js
```

This will show all users and their current team assignments.

---

## Step 2: Run Phase 2 Tests

### Test Workload Calculator & Assignment

```bash
node src/scripts/test-phase2-assignment.js
```

**What it tests:**

1. ✅ Get team members
2. ✅ Calculate workload for each member
3. ✅ Find least busy member
4. ✅ Get team workload statistics
5. ✅ Assign ticket to team member
6. ✅ Verify assignment in database
7. ✅ Check escalation history log

---

## Step 3: Test Real Ticket Assignment

### Create a Test Ticket via Chatbot

1. Go to your chat interface
2. Create a ticket (e.g., "I need help with software installation")
3. AI should:
   - Determine team (Software Team = 2)
   - Create ticket
   - **Auto-assign to least busy team member**

### Verify Assignment

Check in Supabase:

```sql
-- Check recent tickets and their assignments
SELECT
  id,
  name,
  _groups_assign_id as team_id,
  _users_id_assign as assigned_user,
  status_id,
  status_label,
  created_at
FROM ticket_details
ORDER BY created_at DESC
LIMIT 5;
```

### Check Escalation History

```sql
-- Check assignment logs
SELECT
  ticket_id,
  escalation_type,
  from_user_id,
  to_user_id,
  reason,
  created_at
FROM escalation_history
ORDER BY created_at DESC
LIMIT 10;
```

---

## Step 4: Test in Support Dashboard

1. **Login as a support team member**

   - User should have `team_id` set
   - User should have `is_available = true`

2. **Go to Support Dashboard** (`/support`)

3. **Check "My Tickets"**
   - Should show tickets assigned to you
   - Should NOT show unassigned tickets (no Team Queue)

---

## Expected Results

### ✅ Success Indicators:

1. **Workload Calculator:**

   - Returns team members
   - Calculates workload correctly
   - Identifies least busy member

2. **Ticket Assignment:**

   - New tickets automatically assigned
   - Assignment logged in `escalation_history`
   - Ticket status updated to "Processing (assigned)"
   - `_users_id_assign` field populated

3. **Support Dashboard:**
   - Members see only their assigned tickets
   - No "Available Tickets" section (Team Queue removed)

### ❌ Common Issues:

1. **"No team members found"**

   - **Fix:** Set `team_id` for users in database
   - **SQL:** `UPDATE users SET team_id = 2 WHERE email = 'user@company.com';`

2. **"Assignment failed"**

   - **Check:** Are users marked as available?
   - **SQL:** `UPDATE users SET is_available = true WHERE team_id = 2;`

3. **"Column \_users_id_assign does not exist"**

   - **Fix:** Run migration `004_add_user_assignment_to_tickets.sql`

4. **"No escalation_history table"**
   - **Fix:** Run migration `007_add_escalation_tracking.sql`

---

## Troubleshooting

### Check User Setup

```sql
-- Check users with team assignments
SELECT
  user_id,
  email,
  full_name,
  team_id,
  is_team_head,
  is_available,
  glpi_user_id
FROM users
WHERE team_id IS NOT NULL
ORDER BY team_id, is_team_head DESC;
```

### Check Ticket Assignments

```sql
-- Check recent ticket assignments
SELECT
  t.id,
  t.name,
  t._groups_assign_id as team,
  t._users_id_assign as assigned_to,
  u.email as assignee_email,
  t.status_label,
  t.created_at
FROM ticket_details t
LEFT JOIN users u ON t._users_id_assign = u.user_id OR t._users_id_assign = u.glpi_user_id
ORDER BY t.created_at DESC
LIMIT 10;
```

### Check Workload

```sql
-- Count active tickets per user
SELECT
  _users_id_assign as user_id,
  COUNT(*) as active_tickets
FROM ticket_details
WHERE _users_id_assign IS NOT NULL
  AND status_id IN (2, 3, 4) -- Processing, Planned, Pending
GROUP BY _users_id_assign
ORDER BY active_tickets DESC;
```

---

## Next Steps

Once Phase 2 is working:

- ✅ Tickets are auto-assigned
- ✅ Support members see their tickets
- ✅ Workload is calculated correctly

Proceed to **Phase 3: API Endpoints** for:

- Resolution form API
- Status update API (with mandatory resolution)
- Reassignment API
- Escalation API
