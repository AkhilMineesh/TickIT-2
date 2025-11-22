# Support Team Workflow Guide

## Overview

The support team workflow allows support team members to:

1. View available (unclaimed) tickets
2. Claim tickets to work on them
3. Update ticket status as they work
4. Automatically track SLA compliance

## Accessing the Support Dashboard

1. Navigate to `/support` in your browser
2. You'll see two tabs:
   - **Available Tickets**: Unclaimed tickets waiting for assignment
   - **My Tickets**: Tickets you've claimed and are working on

## How It Works

### 1. Viewing Available Tickets

- The dashboard shows all unclaimed tickets (status = New, no assignee)
- **Chat tickets are prioritized** and shown first
- You can filter by source: All, Chat, Email, GLPI
- Search functionality to find specific tickets

### 2. Claiming a Ticket

When you click **"Claim Ticket"**:

- The ticket is assigned to you (`_users_id_assign` = your user ID)
- Ticket status changes to "Processing (assigned)"
- **Response SLA is automatically marked as "met"** ✅
- The ticket moves from "Available Tickets" to "My Tickets"

### 3. Updating Ticket Status

In the "My Tickets" tab, you can update the status:

- **Processing**: Currently working on it
- **Pending**: Waiting for user response or information
- **Solved**: Issue resolved, waiting for user confirmation
- **Closed**: Ticket fully closed

When you update status to **Solved** or **Closed**:

- **Resolution SLA is automatically marked as "met"** ✅
- The ticket is removed from "My Tickets" (only shows active tickets)

## SLA Integration

### Response SLA

- **Met when**: Ticket is claimed (assigned to you)
- **Breached when**: Deadline passes without anyone claiming it

### Resolution SLA

- **Met when**: Status is updated to "Solved" or "Closed" before deadline
- **Breached when**: Deadline passes without resolution

## API Endpoints

### Claim Ticket

```
POST /api/tickets/claim
Body: {
  "ticket_id": 123,
  "user_id": 456
}
```

### Update Status

```
POST /api/tickets/update-status
Body: {
  "ticket_id": 123,
  "status_id": 5,  // 2=Processing, 4=Pending, 5=Solved, 6=Closed
  "user_id": 456
}
```

## Features

- ✅ **Auto-refresh**: Dashboard refreshes every 30 seconds
- ✅ **Chat priority**: Chat tickets shown first
- ✅ **Source filtering**: Filter by Chat, Email, GLPI
- ✅ **Search**: Search by ticket ID, name, or content
- ✅ **SLA tracking**: Automatic SLA status updates
- ✅ **Real-time updates**: Changes reflect immediately

## Workflow Example

1. **9:00 AM** - New chat ticket created (#42)
2. **9:01 AM** - Support team member sees it in "Available Tickets"
3. **9:01 AM** - Support team member clicks "Claim Ticket"
   - ✅ Response SLA marked as "met" (within 2 minutes)
   - Ticket moves to "My Tickets"
4. **9:03 AM** - Support team member works on the ticket
5. **9:05 AM** - Support team member updates status to "Solved"
   - ✅ Resolution SLA marked as "met" (within 4 minutes)
   - Ticket removed from "My Tickets"

## Notes

- Only tickets with `status_id = 1` (New) and no assignee appear in "Available Tickets"
- Only tickets with `status_id` 2, 3, or 4 (Processing/Planned/Pending) appear in "My Tickets"
- You can only claim tickets that aren't already assigned
- You can only update status for tickets you've claimed
- SLA tracking happens automatically when you claim or update status

