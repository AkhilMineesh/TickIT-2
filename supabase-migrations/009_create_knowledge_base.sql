-- Knowledge Base Migration
-- Creates tables for knowledge base articles and user interactions

-- Main knowledge base articles table
CREATE TABLE IF NOT EXISTS knowledge_base_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  summary TEXT, -- Brief summary for preview (auto-generated or manual)
  category TEXT, -- e.g., "Network", "Software", "Hardware", "Account", "General"
  tags TEXT[], -- Array of tags for better search
  
  -- Status management
  status TEXT DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  
  -- Analytics
  view_count INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  not_helpful_count INTEGER DEFAULT 0,
  
  -- Embedding for semantic search (optional - can be added later)
  -- embedding vector(1536), -- Uncomment if using pgvector extension
  
  -- Relationships
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for fast search
CREATE INDEX IF NOT EXISTS idx_kb_articles_status ON knowledge_base_articles(status) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_kb_articles_category ON knowledge_base_articles(category);
CREATE INDEX IF NOT EXISTS idx_kb_articles_tags ON knowledge_base_articles USING gin(tags);
CREATE INDEX IF NOT EXISTS idx_kb_articles_created_at ON knowledge_base_articles(created_at DESC);

-- Full-text search index (PostgreSQL built-in)
CREATE INDEX IF NOT EXISTS idx_kb_articles_fts ON knowledge_base_articles 
  USING gin(to_tsvector('english', coalesce(title, '') || ' ' || coalesce(content, '') || ' ' || coalesce(summary, '')));

-- Interactions/analytics table
CREATE TABLE IF NOT EXISTS knowledge_base_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID REFERENCES knowledge_base_articles(id) ON DELETE CASCADE,
  user_query TEXT NOT NULL,
  was_helpful BOOLEAN,
  led_to_ticket BOOLEAN DEFAULT false,
  ticket_id TEXT, -- GLPI ticket ID if ticket was created after viewing
  
  -- Metadata
  user_email TEXT,
  session_id TEXT,
  source TEXT DEFAULT 'chat', -- 'chat', 'email', 'web'
  
  -- Timestamps
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  feedback_at TIMESTAMPTZ
);

-- Indexes for analytics queries
CREATE INDEX IF NOT EXISTS idx_kb_interactions_article_id ON knowledge_base_interactions(article_id);
CREATE INDEX IF NOT EXISTS idx_kb_interactions_viewed_at ON knowledge_base_interactions(viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_kb_interactions_was_helpful ON knowledge_base_interactions(was_helpful) WHERE was_helpful IS NOT NULL;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_kb_article_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
CREATE TRIGGER trigger_update_kb_article_updated_at
  BEFORE UPDATE ON knowledge_base_articles
  FOR EACH ROW
  EXECUTE FUNCTION update_kb_article_updated_at();

-- Function to update view count
CREATE OR REPLACE FUNCTION increment_kb_article_view_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE knowledge_base_articles
  SET view_count = view_count + 1
  WHERE id = NEW.article_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-increment view count
CREATE TRIGGER trigger_increment_kb_view_count
  AFTER INSERT ON knowledge_base_interactions
  FOR EACH ROW
  EXECUTE FUNCTION increment_kb_article_view_count();

-- RLS Policies (Row Level Security)
ALTER TABLE knowledge_base_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_base_interactions ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read published articles
CREATE POLICY "Anyone can view published articles"
  ON knowledge_base_articles
  FOR SELECT
  USING (status = 'published');

-- Policy: Only authenticated users can create interactions
CREATE POLICY "Authenticated users can create interactions"
  ON knowledge_base_interactions
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Policy: Users can view their own interactions
CREATE POLICY "Users can view their own interactions"
  ON knowledge_base_interactions
  FOR SELECT
  USING (true); -- Can be restricted to user_email match if needed

-- Note: Admin CRUD policies should be added separately based on your auth setup
-- For now, service role key will bypass RLS

COMMENT ON TABLE knowledge_base_articles IS 'Knowledge base articles for self-service support';
COMMENT ON TABLE knowledge_base_interactions IS 'Tracks user interactions with knowledge base articles for analytics';

