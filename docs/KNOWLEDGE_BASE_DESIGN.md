# Knowledge Base System Design

## Overview
The Knowledge Base (KB) system will integrate seamlessly with the existing chatbot to provide instant self-service support by suggesting relevant articles before ticket creation.

## Architecture

### Flow Diagram
```
User Query → KB Search → Relevant Articles Found?
                          ↓ Yes                    ↓ No
                    Suggest Articles          Continue to General Query/Ticket Creation
                          ↓
                    Issue Resolved?
                          ↓ Yes        ↓ No
                    Mark Helpful    Create Ticket
```

## Database Schema

### `knowledge_base_articles` Table
```sql
CREATE TABLE IF NOT EXISTS knowledge_base_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  summary TEXT, -- Brief summary for preview
  category TEXT, -- e.g., "Network", "Software", "Hardware", "Account"
  tags TEXT[], -- Array of tags for better search
  status TEXT DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  
  -- Metadata
  view_count INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  not_helpful_count INTEGER DEFAULT 0,
  
  -- Embedding for semantic search (optional, can be added later)
  embedding vector(1536), -- OpenAI ada-002 embedding dimension
  
  -- Relationships
  created_by UUID REFERENCES users(id),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kb_articles_status ON knowledge_base_articles(status);
CREATE INDEX IF NOT EXISTS idx_kb_articles_category ON knowledge_base_articles(category);
CREATE INDEX IF NOT EXISTS idx_kb_articles_fts ON knowledge_base_articles USING gin(to_tsvector('english', title || ' ' || content));
CREATE INDEX IF NOT EXISTS idx_kb_articles_tags ON knowledge_base_articles USING gin(tags);
```

### `knowledge_base_interactions` Table (Analytics)
```sql
CREATE TABLE IF NOT EXISTS knowledge_base_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID REFERENCES knowledge_base_articles(id) ON DELETE CASCADE,
  user_query TEXT NOT NULL,
  was_helpful BOOLEAN,
  led_to_ticket BOOLEAN DEFAULT false,
  ticket_id UUID, -- If a ticket was created after viewing article
  
  -- Metadata
  user_email TEXT,
  session_id TEXT,
  
  -- Timestamps
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  feedback_at TIMESTAMPTZ
);
```

## Search Strategy

### Phase 1: Keyword/Full-Text Search (Initial Implementation)
- Use PostgreSQL's full-text search (tsvector/tsquery)
- Search across title, content, and tags
- Return top 3-5 most relevant articles
- Ranking based on:
  1. Title match (highest weight)
  2. Tag match
  3. Content match

### Phase 2: Semantic/Vector Search (Future Enhancement)
- Generate embeddings using OpenAI ada-002 or similar
- Store embeddings in `embedding` column
- Use vector similarity search for better semantic matching
- Can use pgvector extension for PostgreSQL

## API Design

### `/api/knowledge-base/search`
```javascript
POST /api/knowledge-base/search
Body: { query: "user query string", limit: 5 }
Response: {
  articles: [
    {
      id, title, summary, category, tags,
      relevance_score, view_count
    }
  ],
  total: number
}
```

### `/api/knowledge-base/articles` (CRUD)
- GET: List all articles (with filters)
- POST: Create new article (admin only)
- PUT: Update article
- DELETE: Delete article

### `/api/knowledge-base/articles/[id]`
- GET: Get single article
- PUT: Update article
- DELETE: Delete article

### `/api/knowledge-base/articles/[id]/feedback`
```javascript
POST /api/knowledge-base/articles/[id]/feedback
Body: { was_helpful: boolean, query: "original user query" }
```

## Service Layer

### `knowledge-base.service.js`
```javascript
// Core functions:
- searchArticles(query, options) - Main search function
- getArticleById(id)
- createArticle(data)
- updateArticle(id, data)
- deleteArticle(id)
- recordInteraction(articleId, query, metadata)
- recordFeedback(articleId, wasHelpful, ticketId)
```

### Integration with Pipeline
Modify `pipeline.service.js`:
```javascript
// NEW FLOW:
1. User query received
2. Search KB for relevant articles
3. If articles found (relevance > threshold):
   - Return articles with "Did this help?" prompt
   - If user says yes → record as helpful, done
   - If user says no → proceed to ticket creation OR general query
4. If no articles found → continue existing flow
```

## UI Components

### 1. Admin Knowledge Base Manager
- Location: `/admin/knowledge-base`
- Features:
  - List all articles (table view with filters)
  - Create/Edit article (rich text editor)
  - Categories and tags management
  - Article status management (draft/published)
  - View analytics (view counts, helpful feedback)

### 2. Chat Interface Integration
- Display KB suggestions in a card format
- Show article preview (title, summary)
- "View Article" button
- "Yes, this helped" / "No, create ticket" buttons
- Smooth transitions

### 3. Article Viewer (Modal/Page)
- Full article content with formatting
- Related articles section
- Feedback buttons (thumbs up/down)
- Print/Share options

## Chatbot Integration Flow

### Updated `processUserRequest` Flow:
```javascript
1. Receive user message
2. Search knowledge base with user query
3. If relevant articles found (score > 0.6):
   a. Return KB suggestions in response
   b. Ask: "Did any of these articles help resolve your issue?"
   c. Wait for user response
   d. If yes: Record feedback, end
   e. If no or timeout: Continue to existing flow (determineGLPIAction)
4. If no articles found: Continue normal flow
```

## Response Format

### KB Suggestions Response:
```markdown
## 📚 Knowledge Base Articles

I found these articles that might help:

### 1. [Article Title]
[Summary/preview...]
**Category:** Network | **Views:** 245

### 2. [Article Title]
[Summary/preview...]

**Did any of these articles help resolve your issue?**
- ✅ Yes, my issue is resolved
- ❌ No, I still need help → [Create ticket]
```

## Implementation Phases

### Phase 1: Foundation (Week 1)
- [x] Design schema and architecture
- [ ] Create database migration
- [ ] Build basic KB service (CRUD + search)
- [ ] Create API routes

### Phase 2: Integration (Week 2)
- [ ] Integrate KB search into pipeline
- [ ] Update chat interface to show KB suggestions
- [ ] Add feedback mechanism

### Phase 3: Admin UI (Week 3)
- [ ] Build admin knowledge base manager
- [ ] Rich text editor for articles
- [ ] Categories and tags management

### Phase 4: Enhancement (Week 4)
- [ ] Analytics dashboard
- [ ] Popular articles section
- [ ] Semantic search (if needed)

## Environment Considerations

- Use existing Supabase instance
- Leverage OpenAI for generating article summaries (optional)
- Consider Redis caching for popular searches (future)

## Security

- RBAC: Only admins can create/edit/delete articles
- All users can view published articles
- Track all interactions for analytics

