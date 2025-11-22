# Ticket to Knowledge Base Integration

When a ticket is resolved (status changes to "Solved" or "Closed"), the system can automatically prompt the user to create a Knowledge Base article from that ticket.

## How It Works

1. **Ticket Resolution Detection**: When a ticket is updated via `/api/solman/tickets/[id]` (PUT), the endpoint checks if:
   - Status changed from non-resolved to "Solved" or "Closed"
   - Ticket has resolution notes
   - If both conditions are met, returns `shouldCreateKBArticle: true`

2. **KB Article Generation**: The system automatically converts ticket data to KB article format:
   - Title: Ticket title
   - Summary: Auto-generated from description/resolution
   - Content: Problem description + Solution (from resolution notes)
   - Category: Ticket category
   - Tags: Auto-generated from ticket metadata + "ticket-resolution"

3. **User Review & Edit**: User can preview and edit the article before creating it.

## Integration Guide

### Using the Hook (Recommended)

```jsx
import { useTicketToKB } from "@/hooks/useTicketToKB";

function YourComponent() {
  const { handleTicketUpdate, KBModal } = useTicketToKB();

  const handleStatusUpdate = async (ticketId, newStatus) => {
    const response = await fetch(`/api/solman/tickets/${ticketId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });

    const result = await response.json();
    
    if (result.success) {
      // Handle successful update
      console.log("Ticket updated:", result.ticket);
      
      // Check if KB article should be created
      handleTicketUpdate(result);
    }
  };

  return (
    <>
      {/* Your component UI */}
      <KBModal />
    </>
  );
}
```

### Manual Integration

```jsx
import { useState } from "react";
import CreateKBFromTicketModal from "@/components/knowledge-base/CreateKBFromTicketModal";

function YourComponent() {
  const [showKBModal, setShowKBModal] = useState(false);
  const [ticketId, setTicketId] = useState(null);

  const handleTicketUpdate = async (ticketId, updateData) => {
    const response = await fetch(`/api/solman/tickets/${ticketId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updateData),
    });

    const result = await response.json();
    
    if (result.success && result.shouldCreateKBArticle) {
      setTicketId(ticketId);
      setShowKBModal(true);
    }
  };

  return (
    <>
      {/* Your component UI */}
      <CreateKBFromTicketModal
        ticketId={ticketId}
        isOpen={showKBModal}
        onClose={() => setShowKBModal(false)}
        onSuccess={(article) => {
          console.log("KB Article created:", article);
          setShowKBModal(false);
        }}
      />
    </>
  );
}
```

## API Endpoints

### GET /api/knowledge-base/articles/from-ticket?ticketId={id}
Generate a KB article preview from a ticket.

**Response:**
```json
{
  "success": true,
  "article": {
    "title": "...",
    "content": "...",
    "summary": "...",
    "category": "...",
    "tags": [...],
    "status": "draft"
  },
  "ticket": {
    "id": "...",
    "title": "...",
    "status": "..."
  },
  "existingArticle": null
}
```

### POST /api/knowledge-base/articles/from-ticket
Create a KB article from a ticket.

**Request:**
```json
{
  "ticketId": "...",
  "articleData": {
    "title": "...",
    "content": "...",
    "summary": "...",
    "category": "...",
    "tags": [...],
    "status": "draft"
  },
  "userId": "optional-user-id"
}
```

**Response:**
```json
{
  "success": true,
  "article": { ... },
  "message": "Knowledge Base article created successfully"
}
```

## Service Functions

### `convertTicketToKBArticle(ticket, options)`
Converts a ticket object to KB article format.

**Parameters:**
- `ticket` (Object): Ticket object with title, description, resolution, etc.
- `options` (Object): Optional overrides for title, content, category, etc.

**Returns:** Object with article data ready for KB creation.

## Notes

- Articles are created with status "draft" by default for review
- The system checks for existing KB articles for the same ticket
- Metadata about the source ticket is preserved in the article
- Tags are auto-generated but can be edited before creation

