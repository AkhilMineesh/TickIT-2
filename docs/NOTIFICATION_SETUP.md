# SLA Breach Notification Setup Guide

## Overview

The notification system alerts admins when SLA breaches occur. It includes:

- **Bell icon** in the admin dashboard header showing unread breach count
- **Alert dropdown** showing breach details when clicked
- **Real-time updates** via Supabase subscriptions
- **Mark as read** functionality

## Setup Steps

### 1. Run Database Migration

Run the migration to add the `is_read` field to the `sla_alerts` table:

```sql
-- Run this in your Supabase SQL editor
ALTER TABLE sla_alerts
ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_sla_alerts_unread ON sla_alerts(ticket_id, is_read) WHERE is_read = false;
```

Or run the migration file:

```bash
# The migration file is at:
# supabase-migrations/003_add_read_status_to_alerts.sql
```

### 2. Verify Components

The following components have been created:

- ✅ `src/components/NotificationBell.jsx` - Bell icon with alert count
- ✅ Integrated into `src/components/AdminDashboard.jsx`
- ✅ Updated `src/services/sla-engine.service.js` to mark alerts as unread

### 3. Test the System

1. **Create a test ticket** that will breach SLA
2. **Wait for SLA breach** (or manually trigger by updating ticket status)
3. **Check admin dashboard** - you should see:
   - Bell icon with red badge showing count
   - Click bell to see alert list
   - Click an alert to mark it as read

## Features

### Notification Bell

- Shows count of unread breach alerts
- Red badge with number (shows "9+" if more than 9)
- Click to open dropdown with alerts

### Alert Dropdown

- Lists all unread breach alerts
- Shows:
  - Alert type (Response/Resolution Breach)
  - Ticket ID and name
  - Time ago (e.g., "5m ago", "2h ago")
  - Alert message
- **Mark all read** button to clear all alerts
- Click individual alert to mark as read
- Auto-refreshes every 30 seconds
- Real-time updates via Supabase subscriptions

### Alert Details

Each alert shows:

- **Type**: Response Breach or Resolution Breach
- **Ticket**: Ticket ID and name
- **Time**: Relative time (e.g., "Just now", "5m ago")
- **Message**: Full breach message

## How It Works

1. **When SLA breaches:**

   - `sla-engine.service.js` creates an alert in `sla_alerts` table
   - Alert is marked as `is_read: false` by default
   - Alert type is `"breached"`

2. **Notification Bell:**

   - Fetches unread breach alerts on mount
   - Subscribes to real-time changes
   - Updates count automatically

3. **Marking as Read:**
   - Click an alert → marks that alert as read
   - Click "Mark all read" → marks all visible alerts as read
   - Count updates immediately

## Database Schema

The `sla_alerts` table now includes:

```sql
is_read BOOLEAN DEFAULT false
```

## Troubleshooting

### Bell icon not showing

- Check that you're logged in as admin
- Verify the component is imported in AdminDashboard
- Check browser console for errors

### Alerts not appearing

- Verify migration was run successfully
- Check that SLA breaches are actually occurring
- Check Supabase logs for errors
- Verify `is_read` field exists in `sla_alerts` table

### Real-time updates not working

- Check Supabase connection
- Verify RLS policies allow reading alerts
- Check browser console for subscription errors

## Future Enhancements

Potential improvements:

- [ ] Email notifications for breaches
- [ ] Sound notification option
- [ ] Filter alerts by type (response/resolution)
- [ ] Link to ticket detail from alert
- [ ] Alert history page
- [ ] Notification preferences
