# Testing Reassignment Flow

## Overview

This guide will help you test the complete ticket reassignment flow to ensure admins can reassign tickets and support team members see updates in real-time.

---

## Prerequisites

1. ✅ **Next.js dev server running** (`npm run dev`)
2. ✅ **Database migrations applied** (especially `004_add_user_assignment_to_tickets.sql` and `005_add_team_membership_to_users.sql`)
3. ✅ **At least one admin user** with `role = "admin"` or `role = "super admin"`
4. ✅ **At least two team members** in the same team:
   - Member A: Assigned to a ticket
   - Member B: Available to receive the reassigned ticket
5. ✅ **At least one assigned ticket** (assigned to Member A)

---

## Test Steps

### Step 1: Verify Test Data

Before testing, verify you have the required data:

```sql
-- Check admin users
SELECT user_id, full_name, email, role, team_id, is_team_head
FROM users
WHERE role IN ('admin', 'super admin', 'super_admin')
LIMIT 5;

-- Check team members (should have at least 2 in same team)
SELECT user_id, full_name, email, team_id, is_available, is_team_head
FROM users
WHERE team_id IS NOT NULL
ORDER BY team_id, is_team_head DESC;

-- Check assigned tickets
SELECT
  id,
  name,
  _users_id_assign,
  _groups_assign_id,
  _groups_assign_label,
  status_label
FROM ticket_details
WHERE _users_id_assign IS NOT NULL
  AND status_id IN (2, 3, 4) -- Processing, Planned, Pending
LIMIT 5;
```

**Expected:**

- ✅ At least 1 admin user
- ✅ At least 2 team members in the same team
- ✅ At least 1 ticket assigned to a team member

---

### Step 2: Log in as Admin

1. **Open browser** → Go to `http://localhost:3000/login`
2. **Log in with admin credentials**
   - Use an account with `role = "admin"` or `role = "super admin"`
3. **Verify redirection**
   - Admin without `team_id` → Should go to `/admin` (Admin Dashboard)
   - Admin with `team_id` → Should go to `/support` (Support Dashboard)
   - If redirected to Support Dashboard, click "Team Overview" button to go to Admin Dashboard

**Expected:**

- ✅ Admin Dashboard loads
- ✅ Ticket list is visible
- ✅ "Reassign" button appears in ticket rows (for assigned tickets only)

---

### Step 3: Identify Test Ticket

1. **In Admin Dashboard**, go to "Tickets" tab
2. **Find a ticket that:**
   - Has `_users_id_assign` (assigned to someone)
   - Status is "Processing", "Planned", or "Pending"
   - Has a team (`_groups_assign_id`)
3. **Note down:**
   - Ticket ID
   - Current assignee (`_users_id_assign`)
   - Team ID (`_groups_assign_id`)

**Expected:**

- ✅ At least one ticket with "Reassign" button visible
- ✅ Button only appears for assigned tickets

---

### Step 4: Test Reassignment Modal

1. **Click "Reassign" button** on a ticket
2. **Verify modal opens** with:
   - Ticket details in header
   - Current assignee shown (if available)
   - Team member dropdown
   - Reason text field

**Expected:**

- ✅ Modal opens correctly
- ✅ Current assignee is displayed
- ✅ Dropdown shows available team members (excluding current assignee)
- ✅ All team members from the ticket's team are listed

**If dropdown is empty:**

- Check that team has multiple members
- Check that other members have `is_available = true`
- Check that ticket's `_groups_assign_id` matches team members' `team_id`

---

### Step 5: Test Validation

1. **Try to submit empty form**
   - Leave team member unselected
   - Leave reason empty
   - Click "Reassign Ticket"

**Expected:**

- ✅ Submit button is disabled
- ✅ Error message: "Please select a team member and provide a reason"

2. **Select team member but leave reason empty**
   - Select a team member
   - Leave reason empty
   - Try to submit

**Expected:**

- ✅ Error message appears
- ✅ Form doesn't submit

---

### Step 6: Perform Reassignment

1. **Select a team member** from dropdown

   - Choose a different member from the current assignee
   - Verify they're from the same team

2. **Enter reason**

   - Example: "Member has more experience with this type of issue"

3. **Click "Reassign Ticket"**

**Expected:**

- ✅ Loading state appears ("Reassigning...")
- ✅ Modal closes after success
- ✅ Admin Dashboard refreshes
- ✅ Ticket assignment updated in database

**Verify in database:**

```sql
-- Check ticket assignment updated
SELECT
  id,
  name,
  _users_id_assign,
  _groups_assign_id,
  updated_at
FROM ticket_details
WHERE id = <TICKET_ID>;

-- Check escalation_history created
SELECT
  ticket_id,
  from_user_id,
  to_user_id,
  reason,
  action_type,
  created_at
FROM escalation_history
WHERE ticket_id = <TICKET_ID>
ORDER BY created_at DESC
LIMIT 1;
```

**Expected:**

- ✅ Ticket's `_users_id_assign` changed to new member
- ✅ `updated_at` timestamp updated
- ✅ Entry in `escalation_history` with `action_type = 'reassign'`

---

### Step 7: Verify Support Dashboard Update (Real-time)

1. **Open new browser tab/window** (or use incognito)
2. **Log in as the NEW assignee** (Member B)
   - Use credentials for the team member you reassigned the ticket to
3. **Go to Support Dashboard** (`/support`)

**Expected:**

- ✅ Ticket appears in "My Tickets" section
- ✅ Update should appear within 30 seconds (real-time subscription)
- ✅ If real-time doesn't work, auto-refresh (every 30 seconds) will show it

**If ticket doesn't appear:**

- Wait up to 30 seconds (auto-refresh interval)
- Check browser console for errors
- Verify user ID matches ticket's `_users_id_assign`
- Verify ticket status is active (not Closed)

---

### Step 8: Verify Old Assignee No Longer Sees Ticket

1. **Log in as the OLD assignee** (Member A - the one who originally had the ticket)
2. **Go to Support Dashboard** (`/support`)

**Expected:**

- ✅ Ticket should NOT appear in "My Tickets"
- ✅ Ticket was removed from their dashboard

---

### Step 9: Test Mobile View

1. **In Admin Dashboard**, resize browser to mobile width
2. **Find ticket in mobile card view**
3. **Click "Reassign Ticket" button**

**Expected:**

- ✅ Button appears in mobile view
- ✅ Modal opens correctly
- ✅ Form works on mobile

---

### Step 10: Test Permissions (Non-Admin User)

1. **Log in as a non-admin user** (team member)
2. **Try to access Admin Dashboard** (`/admin`)

**Expected:**

- ✅ Redirected or access denied (RouteGuard protection)

---

## Troubleshooting

### Issue: "Reassign" button not visible

**Check:**

- User is an admin (`role = "admin"` or `"super admin"`)
- Ticket has `_users_id_assign` (is assigned)
- Refresh the page

**Fix:**

```sql
-- Verify user is admin
SELECT user_id, role FROM users WHERE user_id = '<YOUR_USER_ID>';

-- Verify ticket is assigned
SELECT id, _users_id_assign FROM ticket_details WHERE id = <TICKET_ID>;
```

---

### Issue: No team members in dropdown

**Check:**

- Ticket has `_groups_assign_id`
- Team has multiple members
- Members have `is_available = true`
- Current assignee is filtered out

**Fix:**

```sql
-- Check team members
SELECT
  user_id,
  full_name,
  team_id,
  is_available,
  is_team_head
FROM users
WHERE team_id = <TICKET_TEAM_ID>
  AND is_available = true;

-- Verify ticket team
SELECT
  id,
  _groups_assign_id,
  _groups_assign_label
FROM ticket_details
WHERE id = <TICKET_ID>;
```

---

### Issue: Reassignment succeeds but ticket doesn't appear in new assignee's dashboard

**Check:**

- Ticket's `_users_id_assign` updated in database
- New assignee's `user_id` matches ticket's `_users_id_assign`
- Ticket status is active (not Closed)
- Support Dashboard query uses correct field

**Fix:**

```sql
-- Verify assignment
SELECT
  id,
  name,
  _users_id_assign,
  status_id,
  status_label
FROM ticket_details
WHERE id = <TICKET_ID>;

-- Check new assignee's user_id
SELECT user_id, full_name, email FROM users WHERE email = '<NEW_ASSIGNEE_EMAIL>';
```

**Manual refresh:**

- Wait 30 seconds (auto-refresh)
- Or manually refresh Support Dashboard
- Check browser console for real-time subscription errors

---

### Issue: Real-time updates not working

**Check:**

- Supabase real-time is enabled
- Browser console for subscription errors
- Network tab for WebSocket connection

**Fix:**

- Real-time may not work in development without proper Supabase setup
- Auto-refresh (30 seconds) will still work as backup
- Manual refresh will always work

---

## Success Criteria

✅ **All tests pass if:**

1. Reassign button visible to admins only
2. Modal opens with team members
3. Form validation works
4. Reassignment succeeds
5. Database updated correctly
6. New assignee sees ticket in Support Dashboard
7. Old assignee no longer sees ticket
8. Escalation history recorded
9. Mobile view works
10. Non-admins cannot access reassignment

---

## Quick Test Checklist

- [ ] Admin can see "Reassign" button
- [ ] Modal opens with team members
- [ ] Current assignee displayed correctly
- [ ] Form validation prevents empty submissions
- [ ] Reassignment succeeds
- [ ] Database updated (`_users_id_assign` changed)
- [ ] Escalation history created
- [ ] New assignee sees ticket (real-time or within 30s)
- [ ] Old assignee no longer sees ticket
- [ ] Mobile view works
- [ ] Non-admin cannot access

---

## Next Steps

After testing:

1. ✅ Document any issues found
2. ✅ Verify SLA tracking updates correctly after reassignment
3. ✅ Test with multiple teams
4. ✅ Test edge cases (ticket without team, team with one member, etc.)
