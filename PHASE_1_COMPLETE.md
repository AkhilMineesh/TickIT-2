# Phase 1: Database Schema Setup - COMPLETE ✅

## Migration Files Created

### 1. ✅ `005_add_team_membership_to_users.sql`

**Purpose:** Add team membership fields to users table

**Fields Added:**

- `team_id` (INTEGER) - Team assignment (1=Network, 2=Software, 3=Hardware)
- `is_team_head` (BOOLEAN) - Marks team head/admin
- `is_available` (BOOLEAN) - Tracks if member is available for assignments
- `glpi_user_id` (INTEGER) - GLPI user ID (if different from user_id)

**Indexes Created:**

- `idx_users_team_id` - Fast team-based queries
- `idx_users_team_head` - Fast team head lookups
- `idx_users_available` - Fast available member queries

---

### 2. ✅ `006_create_resolution_forms_table.sql`

**Purpose:** Store mandatory resolution information for closed tickets

**Table:** `ticket_resolutions`

**Fields:**

- `id` (SERIAL PRIMARY KEY)
- `ticket_id` (INTEGER, NOT NULL) - Foreign key to ticket_details
- `resolved_by` (INTEGER, NOT NULL) - User who resolved it
- `resolution_steps` (TEXT, NOT NULL) - **REQUIRED** - Detailed steps
- `root_cause` (TEXT, NOT NULL) - **REQUIRED** - What caused issue
- `prevention_measures` (TEXT) - **OPTIONAL** - How to prevent
- `time_taken_minutes` (INTEGER) - Time to resolve
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

**Constraints:**

- Unique constraint: One resolution per ticket
- Foreign key to ticket_details (cascade delete)

**Indexes:**

- `idx_ticket_resolutions_ticket_id`
- `idx_ticket_resolutions_resolved_by`
- `idx_ticket_resolutions_created_at`

---

### 3. ✅ `007_add_escalation_tracking.sql`

**Purpose:** Track all ticket reassignments and escalations

**Table:** `escalation_history`

**Fields:**

- `id` (SERIAL PRIMARY KEY)
- `ticket_id` (INTEGER, NOT NULL) - Foreign key to ticket_details
- `from_user_id` (INTEGER) - Who escalated (NULL if system)
- `to_user_id` (INTEGER) - Reassigned to user (NULL if to team)
- `to_team_id` (INTEGER) - Transferred to team (NULL if to user)
- `escalation_type` (TEXT, NOT NULL) - Type of escalation
- `reason` (TEXT) - Reason for escalation
- `created_at` (TIMESTAMP)

**Escalation Types:**

- `reassign` - Reassigned to another team member
- `escalate_to_head` - Escalated to team head
- `transfer_team` - Transferred to different team
- `system_assign` - AI/system assignment

**Constraints:**

- Check constraint on `escalation_type`
- Foreign keys to ticket_details and users

**Indexes:**

- Multiple indexes for fast queries by ticket, user, team, type, date

---

## Next Steps

### To Apply Migrations:

1. **Run in Supabase SQL Editor:**

   - Open Supabase Dashboard → SQL Editor
   - Run each migration file in order (005, 006, 007)
   - Or run all three sequentially

2. **Or via Supabase CLI:**
   ```bash
   supabase db push
   ```

### After Migrations:

1. **Update existing users:**

   - Set `team_id` for support team members
   - Set `is_team_head = true` for team heads
   - Set `is_available = true` for active members

2. **Example SQL to update users:**

   ```sql
   -- Example: Set Software Team members
   UPDATE users
   SET team_id = 2, is_available = true
   WHERE email IN ('member1@company.com', 'member2@company.com');

   -- Example: Set Software Team head
   UPDATE users
   SET team_id = 2, is_team_head = true
   WHERE email = 'teamhead@company.com';
   ```

---

## Verification

After running migrations, verify:

```sql
-- Check users table has new columns
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'users'
AND column_name IN ('team_id', 'is_team_head', 'is_available', 'glpi_user_id');

-- Check resolution table exists
SELECT * FROM information_schema.tables WHERE table_name = 'ticket_resolutions';

-- Check escalation table exists
SELECT * FROM information_schema.tables WHERE table_name = 'escalation_history';
```

---

## Ready for Phase 2

Once migrations are applied, proceed to:

- **Phase 2: Core Services**
  - Step 2.1: Create Workload Calculator Service
  - Step 2.2: Create Ticket Assignment Service

