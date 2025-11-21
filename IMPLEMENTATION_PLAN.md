# Implementation Plan: AI-Based Ticket Assignment & Support Workflow

## Overview

This plan implements a complete workflow where:

- AI assigns tickets directly to team members (not just teams)
- Support members see only tickets assigned to them
- Mandatory resolution form appears when updating status
- Team heads can view all team tickets
- No Team Queue needed (direct assignment)

---

## Phase 1: Database Schema Setup

### Step 1.1: Add Team Membership Fields to Users Table

**File:** `supabase-migrations/005_add_team_membership_to_users.sql`

**What to do:**

- Add `team_id` (INTEGER) - References team (1=Network, 2=Software, 3=Hardware)
- Add `is_team_head` (BOOLEAN) - Marks team head/admin
- Add `is_available` (BOOLEAN DEFAULT true) - Tracks if member is available
- Add `glpi_user_id` (INTEGER) - GLPI user ID for assignment (if different from user_id)
- Create indexes for performance

**Why:** Need to know which team each user belongs to and their role

---

### Step 1.2: Add Resolution Form Table

**File:** `supabase-migrations/006_create_resolution_forms_table.sql`

**What to do:**

- Create `ticket_resolutions` table with:
  - `id` (PRIMARY KEY)
  - `ticket_id` (INTEGER, FOREIGN KEY)
  - `resolved_by` (INTEGER, user_id)
  - `resolution_steps` (TEXT) - Detailed steps taken
  - `root_cause` (TEXT) - What caused the issue
  - `prevention_measures` (TEXT) - How to prevent recurrence
  - `time_taken_minutes` (INTEGER)
  - `created_at` (TIMESTAMP)
- Add indexes

**Why:** Store mandatory resolution information when tickets are closed

---

### Step 1.3: Add Escalation/Reassignment Tracking

**File:** `supabase-migrations/007_add_escalation_tracking.sql`

**What to do:**

- Add `escalation_history` table:
  - `id` (PRIMARY KEY)
  - `ticket_id` (INTEGER)
  - `from_user_id` (INTEGER)
  - `to_user_id` (INTEGER, nullable)
  - `to_team_id` (INTEGER, nullable)
  - `escalation_type` (TEXT) - 'reassign', 'escalate_to_head', 'transfer_team'
  - `reason` (TEXT)
  - `created_at` (TIMESTAMP)
- Add indexes

**Why:** Track ticket reassignments and escalations for analytics

---

## Phase 2: Core Services

### Step 2.1: Create Workload Calculation Service

**File:** `src/services/workload-calculator.service.js`

**What to do:**

- Create service to calculate member workload:
  ```javascript
  async function calculateMemberWorkload(userId) {
    // Count active tickets (status: Processing, Planned, Pending)
    // Weight by priority (high priority = more workload)
    // Return workload score
  }
  ```
- Function: `getLeastBusyMember(teamId)` - Returns member with lowest workload
- Function: `getTeamMembers(teamId)` - Get all active members of a team

**Why:** AI needs to know which member has least workload for assignment

---

### Step 2.2: Create Ticket Assignment Service

**File:** `src/services/ticket-assignment.service.js`

**What to do:**

- Function: `assignTicketToMember(ticketId, teamId)`
  - Gets least busy member from team
  - Assigns ticket to that member
  - Updates `_users_id_assign` field
  - Updates status to "Processing (assigned)"
  - Logs assignment
- Function: `reassignTicket(ticketId, fromUserId, toUserId, reason)`
  - Updates assignment
  - Logs in escalation_history
  - Notifies new assignee (optional)

**Why:** Centralized logic for ticket assignment and reassignment

---

### Step 2.3: Update AI Ticket Generation

**File:** `src/services/glpi-request-generator.service.js`

**What to do:**

- Modify `generateCreateRequestWithAI()` to:
  - Still determine team (`_groups_id_assign`)
  - But DON'T set `_users_id_assign` yet (let assignment service handle it)
- After ticket creation, call assignment service:
  ```javascript
  // After ticket is created
  const assignedMember = await assignTicketToMember(
    ticketId,
    parsed._groups_id_assign
  );
  ```

**Why:** AI determines team, but assignment service picks the member

---

### Step 2.4: Update Pipeline Service

**File:** `src/services/pipeline.service.js`

**What to do:**

- After ticket creation, call assignment service:
  ```javascript
  if (action === "create" && glpiResponse?.id) {
    // Initialize SLA
    await slaEngine.initializeSlaTracking(...);

    // Assign to team member
    const teamId = requestBody._groups_id_assign;
    if (teamId) {
      await assignTicketToMember(glpiResponse.id, teamId);
    }
  }
  ```

**Why:** Integrate assignment into ticket creation flow

---

## Phase 3: API Endpoints

### Step 3.1: Create Resolution Form API

**File:** `src/app/api/tickets/resolution/route.js`

**What to do:**

- POST endpoint to save resolution form:
  - Validate all required fields
  - Save to `ticket_resolutions` table
  - Update ticket status to "Solved" or "Closed"
  - Update SLA tracking
- GET endpoint to retrieve resolution for a ticket

**Why:** Store mandatory resolution information

---

### Step 3.2: Update Status Update API

**File:** `src/app/api/tickets/update-status/route.js`

**What to do:**

- Modify to check if status is "Solved" or "Closed"
- If yes, require resolution form data
- If resolution not provided, return error
- If provided, save resolution and update status

**Why:** Enforce mandatory resolution form

---

### Step 3.3: Create Reassignment API

**File:** `src/app/api/tickets/reassign/route.js`

**What to do:**

- POST endpoint to reassign ticket:
  - Validate user has permission
  - Call `reassignTicket()` from assignment service
  - Log in escalation_history
  - Return success/error

**Why:** Allow members to reassign tickets

---

### Step 3.4: Create Escalation API

**File:** `src/app/api/tickets/escalate/route.js`

**What to do:**

- POST endpoint to escalate ticket:
  - Escalate to team head
  - Or transfer to different team
  - Log escalation reason
  - Notify team head (optional)

**Why:** Handle ticket escalations

---

## Phase 4: Frontend Components

### Step 4.1: Update Support Dashboard

**File:** `src/components/SupportDashboard.jsx`

**What to do:**

- Remove "Available Tickets" section (no Team Queue)
- Show only "My Tickets" (tickets where `_users_id_assign === currentUser.id`)
- Add "Reassign" button on each ticket
- Add "Escalate" button on each ticket
- Filter by source (chat, email, glpi)
- Search functionality

**Why:** Support members only see their assigned tickets

---

### Step 4.2: Create Resolution Form Component

**File:** `src/components/tickets/ResolutionForm.jsx`

**What to do:**

- Modal/form component with fields:
  - Resolution Steps (textarea, required)
  - Root Cause (textarea, required)
  - Prevention Measures (textarea, optional)
  - Time Taken (number input, required)
- Submit button (disabled until all required fields filled)
- Cannot close modal without submitting
- Calls `/api/tickets/resolution` on submit

**Why:** Mandatory form for ticket resolution

---

### Step 4.3: Update Status Update Flow

**File:** `src/components/SupportDashboard.jsx`

**What to do:**

- When status dropdown changes to "Solved" or "Closed":
  - Show Resolution Form modal
  - Disable status change until form submitted
  - After form submit, update status
- For other statuses, update normally

**Why:** Enforce resolution form for closed tickets

---

### Step 4.4: Create Reassignment Modal

**File:** `src/components/tickets/ReassignModal.jsx`

**What to do:**

- Modal to reassign ticket:
  - Select team member dropdown
  - Reason textarea (required)
  - Submit button
- Calls `/api/tickets/reassign`

**Why:** Allow members to reassign tickets

---

### Step 4.5: Create Escalation Modal

**File:** `src/components/tickets/EscalateModal.jsx`

**What to do:**

- Modal to escalate ticket:
  - Escalation type dropdown (to team head, to different team)
  - Reason textarea (required)
  - Submit button
- Calls `/api/tickets/escalate`

**Why:** Handle ticket escalations

---

### Step 4.6: Update Team Head Dashboard View

**File:** `src/components/AdminDashboard.jsx` (or create new component)

**What to do:**

- If user is team head (`is_team_head === true`):
  - Show all tickets for their team
  - Filter by: All, Assigned, Unassigned, Escalated
  - Show who each ticket is assigned to
  - Allow reassignment from this view
  - Show team statistics

**Why:** Team heads need oversight of all team tickets

---

## Phase 5: Integration & Testing

### Step 5.1: Update SLA Engine

**File:** `src/services/sla-engine.service.js`

**What to do:**

- Ensure SLA starts when ticket is assigned to member (not just team)
- Update `updateSlaTracking()` to handle member assignment
- Response SLA met when member is assigned

**Why:** SLA should track from member assignment

---

### Step 5.2: Update Email Pipeline

**File:** `src/services/email-pipeline.service.js`

**What to do:**

- After email ticket creation, call assignment service
- Same as chat tickets - assign to team member

**Why:** Email tickets should also be assigned to members

---

### Step 5.3: Create Test Scripts

**Files:**

- `src/scripts/test-assignment.js` - Test AI assignment
- `src/scripts/test-workload.js` - Test workload calculation
- `src/scripts/test-resolution-form.js` - Test resolution form

**What to do:**

- Create test tickets
- Verify assignment logic
- Test resolution form submission
- Test reassignment

**Why:** Verify everything works correctly

---

## Phase 6: Documentation

### Step 6.1: Update Documentation

**Files:**

- `SUPPORT_TEAM_WORKFLOW.md` - Update with new workflow
- `AI_ASSIGNMENT_GUIDE.md` - Document AI assignment logic
- `RESOLUTION_FORM_GUIDE.md` - Document resolution form requirements

**What to do:**

- Document new workflow
- Explain workload calculation
- Document resolution form fields
- Provide examples

**Why:** Help team understand new system

---

## Implementation Order Summary

### Week 1: Foundation

1. ✅ Step 1.1: Add team membership to users table
2. ✅ Step 1.2: Create resolution forms table
3. ✅ Step 1.3: Add escalation tracking table
4. ✅ Step 2.1: Create workload calculator service
5. ✅ Step 2.2: Create ticket assignment service

### Week 2: Core Logic

6. ✅ Step 2.3: Update AI ticket generation
7. ✅ Step 2.4: Update pipeline service
8. ✅ Step 3.1: Create resolution form API
9. ✅ Step 3.2: Update status update API
10. ✅ Step 3.3: Create reassignment API
11. ✅ Step 3.4: Create escalation API

### Week 3: Frontend

12. ✅ Step 4.1: Update Support Dashboard
13. ✅ Step 4.2: Create Resolution Form component
14. ✅ Step 4.3: Update status update flow
15. ✅ Step 4.4: Create Reassignment Modal
16. ✅ Step 4.5: Create Escalation Modal
17. ✅ Step 4.6: Update Team Head Dashboard

### Week 4: Integration & Polish

18. ✅ Step 5.1: Update SLA Engine
19. ✅ Step 5.2: Update Email Pipeline
20. ✅ Step 5.3: Create test scripts
21. ✅ Step 6.1: Update documentation

---

## Dependencies

- **Before Step 2.3:** Complete Step 1.1 (need team_id in users)
- **Before Step 2.4:** Complete Step 2.2 (need assignment service)
- **Before Step 4.2:** Complete Step 3.1 (need resolution API)
- **Before Step 4.3:** Complete Step 4.2 (need resolution form component)
- **Before Step 5.1:** Complete Step 2.2 (need assignment service)

---

## Testing Checklist

- [ ] AI assigns ticket to correct team member
- [ ] Workload calculation is accurate
- [ ] Support member sees only their tickets
- [ ] Resolution form appears when closing ticket
- [ ] Resolution form cannot be skipped
- [ ] Reassignment works correctly
- [ ] Escalation works correctly
- [ ] Team head sees all team tickets
- [ ] SLA starts from member assignment
- [ ] Email tickets also get assigned

---

## Notes

- **Workload Formula:** Can be adjusted based on actual usage
- **Assignment Fallback:** If all members busy, assign to team head
- **Resolution Form:** Can be made optional for certain statuses if needed
- **Notifications:** Can add email/real-time notifications later

