# Phase 1 Testing Guide

This guide will help you test all Phase 1 features to ensure they're working correctly before moving to Phase 2.

## Prerequisites

1. **Database Migration**: Run the CSAT migration

   ```sql
   -- Run this in Supabase SQL Editor
   -- File: supabase-migrations/029_create_csat_surveys.sql
   ```

2. **Environment Variables**: Ensure these are set:

   - `OPENAI_API_KEY` - Required for sentiment analysis and resolution suggestions
   - `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
   - `NEXT_PUBLIC_APP_URL` - Your app URL (for CSAT survey links)

3. **Test Data**: Have at least a few resolved tickets in your database for testing resolution suggestions

---

## Feature 1: CSAT (Customer Satisfaction) System

### Test 1.1: Survey Email Sending

**Steps:**

1. Resolve a ticket (status = "Solved")
2. Check the server logs for: `📊 CSAT survey sent to [email] for ticket [id]`
3. Check the requester's email inbox for the survey email

**Expected Result:**

- Email is sent with survey link
- Survey link format: `{APP_URL}/csat/{survey_id}`

**Check Database:**

```sql
SELECT * FROM csat_surveys
WHERE ticket_id = [YOUR_TICKET_ID]
ORDER BY created_at DESC
LIMIT 1;
```

- Should see a record with `survey_sent_at` populated
- `rating` should be NULL (not yet submitted)

### Test 1.2: Survey Page

**Steps:**

1. Get a survey ID from the database or email link
2. Navigate to: `http://localhost:3000/csat/{survey_id}`
3. Fill out the survey:
   - Select a rating (1-5 stars)
   - Optionally provide NPS score (0-10)
   - Optionally add feedback text
4. Click "Submit Feedback"

**Expected Result:**

- Survey page loads correctly
- Can select rating and submit
- Success message appears after submission
- Database record is updated with rating and feedback

**Check Database:**

```sql
SELECT * FROM csat_surveys
WHERE id = [SURVEY_ID];
```

- `rating` should be set (1-5)
- `feedback_text` should contain your feedback (if provided)
- `nps_score` should be set (if provided)
- `sentiment_score` and `sentiment_label` should be populated (if feedback provided)
- `survey_responded_at` should be set

### Test 1.3: CSAT Metrics API

**Steps:**

1. Make a GET request to: `/api/csat/metrics?start=2024-01-01&end=2024-12-31`
2. Or use browser: `http://localhost:3000/api/csat/metrics?start=2024-01-01&end=2024-12-31`

**Expected Result:**

```json
{
  "success": true,
  "metrics": {
    "total_surveys": 1,
    "total_responses": 1,
    "average_rating": 4.5,
    "nps_score": 75.0,
    "rating_distribution": { "1": 0, "2": 0, "3": 0, "4": 1, "5": 0 },
    "sentiment_distribution": { "positive": 1, "neutral": 0, "negative": 0 },
    "average_sentiment": 0.8
  }
}
```

---

## Feature 2: Sentiment Analysis & Priority Adjustment

### Test 2.1: Positive Sentiment (Should Not Increase Priority)

**Steps:**

1. Create a ticket with positive language:
   ```
   "Hi, I'm having a minor issue with my printer.
   It's not urgent, but I'd appreciate some help when you have time.
   Thanks!"
   ```
2. Check server logs for sentiment analysis output
3. Check the ticket's priority

**Expected Result:**

- Log shows: `📊 Sentiment analysis: positive (score: 0.XX)`
- Priority should remain at default or decrease slightly
- Ticket is created successfully

### Test 2.2: Negative Sentiment (Should Increase Priority)

**Steps:**

1. Create a ticket with negative/frustrated language:
   ```
   "This is extremely frustrating! My computer keeps crashing
   and I can't get any work done. This is urgent and needs
   immediate attention!"
   ```
2. Check server logs
3. Check the ticket's priority

**Expected Result:**

- Log shows: `📊 Sentiment analysis: negative (score: -0.XX)`
- Priority should be increased (e.g., from 3 to 4 or 5)
- Log shows: `Priority adjusted from X to Y`

### Test 2.3: Neutral Sentiment

**Steps:**

1. Create a ticket with neutral language:
   ```
   "I need help resetting my password. Please assist."
   ```
2. Check server logs

**Expected Result:**

- Log shows: `📊 Sentiment analysis: neutral (score: 0.XX)`
- Priority remains unchanged

**Check Logs:**
Look for these log messages in your server console:

```
📊 Sentiment analysis: [label] (score: [score]) - Priority adjusted from [old] to [new]
```

or

```
📊 Sentiment analysis: [label] (score: [score]) - Priority unchanged: [priority]
```

---

## Feature 3: Predictive Ticket Volume Forecasting

### Test 3.1: Forecast API

**Steps:**

1. Make a GET request to: `/api/analytics/forecast?days=7`
2. Or use browser: `http://localhost:3000/api/analytics/forecast?days=7`

**Expected Result:**

```json
{
  "success": true,
  "forecast": {
    "forecast": [10, 12, 8, 15, 11, 9, 13],
    "historical": [...],
    "patterns": {
      "dayOfWeek": {...},
      "hourOfDay": {...},
      "dayOfMonth": {...}
    },
    "confidence": 75,
    "forecastDates": ["2024-01-15", "2024-01-16", ...]
  }
}
```

**Note:** If you don't have enough historical data, the forecast may show zeros or low confidence.

### Test 3.2: Historical Data Collection

**Check Database:**

```sql
-- Check if you have ticket data
SELECT COUNT(*) as total_tickets,
       MIN(created_at) as earliest,
       MAX(created_at) as latest
FROM ticket_details;

SELECT COUNT(*) as total_sap_tickets
FROM solman_tickets;
```

**Expected Result:**

- Should have at least some tickets for forecasting to work
- More data = better forecasts

---

## Feature 4: AI-Powered Resolution Suggestions

### Test 4.1: Resolution Assistant Component

**Steps:**

1. Open a ticket detail page (not resolved)
2. Look for "Resolution Assistant" section
3. Click "Get Suggestions" button
4. Wait for suggestions to load

**Expected Result:**

- Resolution Assistant section appears
- Loading indicator shows "Analyzing similar tickets..."
- Suggestions appear after a few seconds
- Shows:
  - Suggested Resolution Steps
  - Similar Resolved Tickets (if any exist)

### Test 4.2: Resolution Suggestions API

**Steps:**

1. Get a ticket ID (not resolved)
2. Make a GET request to: `/api/tickets/{ticket_id}/resolution-suggestions?type=glpi`
3. Or use browser: `http://localhost:3000/api/tickets/{ticket_id}/resolution-suggestions?type=glpi`

**Expected Result:**

```json
{
  "success": true,
  "suggestions": {
    "ticket_id": 123,
    "ticket_title": "Printer not working",
    "similar_tickets": [
      {
        "ticket_id": 100,
        "title": "Printer issue",
        "category": "Hardware",
        "priority": "Medium",
        "resolution_steps": [...],
        "similarity_reasoning": "..."
      }
    ],
    "resolution_template": {
      "suggested_steps": [
        {"step": 1, "description": "...", "action": "..."}
      ],
      "template": "...",
      "estimated_time": "15 minutes"
    }
  }
}
```

**Note:** If you don't have resolved tickets with resolution summaries, this may return empty results.

### Test 4.3: Similar Ticket Matching

**Prerequisites:**

- Need at least one resolved ticket with resolution steps in `ticket_resolution_summaries` table

**Check Database:**

```sql
SELECT * FROM ticket_resolution_summaries
WHERE resolution_steps IS NOT NULL
LIMIT 5;
```

**Steps:**

1. Create a new ticket similar to an existing resolved ticket
2. Use Resolution Assistant on the new ticket
3. Check if it finds the similar resolved ticket

**Expected Result:**

- Similar tickets are found and ranked
- Resolution steps from similar tickets are shown
- AI-generated resolution template is provided

---

## Troubleshooting

### CSAT Survey Not Sending

**Check:**

1. Is the ticket being resolved through the correct endpoint?
   - GLPI tickets: `/api/tickets/update-status`
   - SAP tickets: `/api/solman/tickets/[id]` (PUT)
2. Does the requester have an email address?
3. Check server logs for errors
4. Verify email service is configured (Gmail OAuth)

### Sentiment Analysis Not Working

**Check:**

1. Is `OPENAI_API_KEY` set in environment variables?
2. Check server logs for OpenAI API errors
3. Fallback keyword-based analysis should still work if OpenAI fails

### Forecast Returns Zeros

**Check:**

1. Do you have historical ticket data?
2. Check if tickets have `created_at` timestamps
3. Try increasing the date range

### Resolution Suggestions Empty

**Check:**

1. Do you have resolved tickets in `ticket_resolution_summaries`?
2. Do those tickets have `resolution_steps` populated?
3. Check if OpenAI API is configured (for AI ranking)
4. Fallback keyword matching should still work

---

## Quick Test Checklist

- [ ] CSAT survey email sent when ticket resolved
- [ ] CSAT survey page loads and accepts submissions
- [ ] CSAT metrics API returns data
- [ ] Sentiment analysis runs on ticket creation
- [ ] Priority adjusts based on negative sentiment
- [ ] Forecast API returns predictions
- [ ] Resolution Assistant component appears in ticket detail
- [ ] Resolution suggestions API returns data
- [ ] Similar tickets are found and displayed

---

## Next Steps

Once all Phase 1 features are tested and working:

1. Document any issues found
2. Fix any bugs
3. Proceed to Phase 2 implementation
