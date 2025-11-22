# Testing Ticket to KB Article Functionality

## Quick Test Page

Navigate to: **`/test/ticket-to-kb`**

This page provides a simple UI to test the ticket-to-KB functionality.

## Step-by-Step Testing Guide

### Method 1: Using the Test Page

1. **Start your development server**
   ```bash
   npm run dev
   ```

2. **Navigate to the test page**
   ```
   http://localhost:3000/test/ticket-to-kb
   ```

3. **Get a ticket ID**
   - Go to Admin Dashboard → Tickets
   - Find a ticket that is NOT resolved (status should be "New", "Processing", or "Pending")
   - Note the ticket ID

4. **Test Resolution**
   - Enter the ticket ID in the test page
   - Click "Test Resolution & Show KB Modal"
   - This will:
     - Update ticket status to "Solved"
     - Add resolution notes
     - Trigger the KB article creation modal

5. **Verify the Modal**
   - Modal should appear showing the generated article
   - You can preview/edit the article
   - Click "Create Article" to save

6. **Verify the Article**
   - Go to Admin Dashboard → Knowledge Base
   - Check that the new article exists
   - Verify it has the correct content from the ticket

### Method 2: Using API Directly

#### Test 1: Update Ticket and Check Response

```bash
# Get a ticket first (replace TICKET_ID)
curl http://localhost:3000/api/solman/tickets/TICKET_ID

# Update ticket to resolved
curl -X PUT http://localhost:3000/api/solman/tickets/TICKET_ID \
  -H "Content-Type: application/json" \
  -d '{
    "status": "Solved",
    "resolution_notes": "Issue resolved successfully."
  }'

# Check response - should have "shouldCreateKBArticle": true
```

#### Test 2: Get Article Preview

```bash
# Get article preview (replace TICKET_ID with a resolved ticket ID)
curl "http://localhost:3000/api/knowledge-base/articles/from-ticket?ticketId=TICKET_ID"
```

#### Test 3: Create KB Article

```bash
# Create KB article from ticket
curl -X POST http://localhost:3000/api/knowledge-base/articles/from-ticket \
  -H "Content-Type: application/json" \
  -d '{
    "ticketId": "TICKET_ID",
    "articleData": {
      "title": "Test Article from Ticket",
      "content": "Test content",
      "category": "General",
      "tags": ["test", "ticket-resolution"],
      "status": "draft"
    }
  }'
```

### Method 3: Manual Testing via Database

1. **Check tickets in Supabase**
   ```sql
   SELECT id, title, status, resolution_notes 
   FROM solman_tickets 
   WHERE status NOT LIKE '%solved%' 
   AND status NOT LIKE '%closed%' 
   LIMIT 5;
   ```

2. **Use the ticket ID in the test page or API**

3. **After creating KB article, verify:**
   ```sql
   SELECT id, title, category, tags, status 
   FROM knowledge_base_articles 
   WHERE tags @> '["ticket-resolution"]'::jsonb
   ORDER BY created_at DESC 
   LIMIT 5;
   ```

## What to Look For

### ✅ Success Indicators

1. **Ticket Update Response**
   - Response includes `"shouldCreateKBArticle": true`
   - Ticket status is "Solved" or "Closed"
   - Ticket has `resolution` or `resolution_notes`

2. **Modal Appearance**
   - Modal opens automatically after ticket is resolved
   - Shows generated article with:
     - Title from ticket
     - Problem description
     - Solution from resolution notes
     - Auto-generated tags including "ticket-resolution"

3. **Article Creation**
   - Article appears in Knowledge Base admin
   - Has status "draft" by default
   - Contains ticket reference

### ❌ Common Issues

1. **Modal doesn't appear**
   - Check browser console for errors
   - Verify ticket was actually resolved (status changed)
   - Check if ticket has resolution notes

2. **"Ticket must be resolved" error**
   - Ticket status must be "Solved" or "Closed"
   - Update ticket status first, then try again

3. **Duplicate article warning**
   - A KB article already exists for this ticket
   - Check existing articles in Knowledge Base

## Testing Checklist

- [ ] Test page loads at `/test/ticket-to-kb`
- [ ] Can enter ticket ID and click test buttons
- [ ] Ticket update returns `shouldCreateKBArticle: true`
- [ ] KB modal appears after resolution
- [ ] Modal shows article preview correctly
- [ ] Can edit article fields (title, content, tags)
- [ ] Can switch between preview and edit mode
- [ ] Can create article successfully
- [ ] Article appears in Knowledge Base
- [ ] Article has correct content from ticket
- [ ] Article is in "draft" status by default

## Debugging

### Check Console Logs

Open browser DevTools (F12) and check:
- Network tab for API responses
- Console tab for any errors
- Look for log messages like:
  - "✅ Ticket was resolved! KB article creation modal should appear."
  - "Error fetching article preview"

### Check Server Logs

Check your terminal/console for:
- API route execution
- Database query errors
- Service function errors

### Verify Database

Check that:
- Ticket exists in `solman_tickets` table
- Ticket has resolution notes
- KB article was created in `knowledge_base_articles` table

## Next Steps

After successful testing:
1. Integrate the hook into your actual ticket update UI
2. Add the `<KBModal />` component to your ticket detail view
3. Call `handleTicketUpdate()` after ticket status updates

