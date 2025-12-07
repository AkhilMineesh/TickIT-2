# Ticket Rate Limiting Implementation

## Overview

This system prevents users from spamming tickets by enforcing two types of rate limits:

1. **Time-based limit**: 1 ticket every 2 minutes
2. **Daily limit**: Maximum 20 tickets per day

## Implementation Details

### Rate Limiter Service

**File**: `src/services/ticket-rate-limiter.service.js`

The service provides:

- `checkRateLimit(userEmail)`: Checks if a user can create a ticket
- `getUserTicketStats(userEmail)`: Returns user's ticket creation statistics

### Rate Limit Rules

```javascript
MIN_TIME_BETWEEN_TICKETS_MS = 2 * 60 * 1000; // 2 minutes
MAX_TICKETS_PER_DAY = 20;
```

### Integration Points

1. **Pipeline Service** (`src/services/pipeline.service.js`):

   - Rate limit checks are performed before creating tickets
   - Applies to both GLPI tickets and SAP tickets
   - Returns a `rate_limited` action if limit is exceeded

2. **API Route** (`src/app/api/chatreq/route.js`):

   - Returns HTTP 429 (Too Many Requests) status when rate limited
   - Includes rate limit information in the response

3. **Chat Interface** (`src/components/ChatInterface.jsx`):
   - Displays user-friendly error messages when rate limited
   - Shows wait time and limit information

## User Experience

When a user exceeds the rate limit, they see:

```
## ⛔ Rate Limit Exceeded

[Reason message]

**Current Limits:**
- Maximum 20 tickets per day
- Minimum 2 minutes between tickets

If you need urgent assistance, please contact support directly.
```

## Error Messages

### Time-based Limit

- **Message**: "Please wait X minute(s) before creating another ticket. You already have an open ticket for this issue."
- **Wait Time**: Calculated based on time remaining until 2 minutes have passed

### Daily Limit

- **Message**: "You have reached the daily limit of 20 tickets. Please wait until tomorrow to create more tickets."
- **Wait Time**: Time until midnight (when the daily limit resets)

## Database Queries

The rate limiter queries both:

- `ticket_details` table (GLPI tickets)
- `solman_tickets` table (SAP tickets)

It checks tickets created today (from midnight) and the most recent ticket to enforce both limits.

## Configuration

To adjust rate limits, modify the constants in `ticket-rate-limiter.service.js`:

```javascript
static MIN_TIME_BETWEEN_TICKETS_MS = 2 * 60 * 1000; // Change to adjust time limit
static MAX_TICKETS_PER_DAY = 5; // Change to adjust daily limit
```

## Error Handling

- On database errors, the system **fails open** (allows ticket creation) to avoid blocking legitimate users
- Errors are logged to console for monitoring
- In production, consider implementing alerting for rate limit errors

## Testing

To test rate limiting:

1. Create a ticket
2. Immediately try to create another ticket (should be blocked for 2 minutes)
3. Create 5 tickets in one day (6th ticket should be blocked)
4. Verify error messages are displayed correctly

## Future Enhancements

Potential improvements:

- Per-user customizable limits (admin configurable)
- Different limits for different user roles
- Rate limit statistics dashboard
- Email notifications when approaching limits
- Whitelist for trusted users/administrators
