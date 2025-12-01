-- Migration: Create tables for user clustering and FAQs
-- This enables FAQ recommendations based on user clustering using K-means algorithm

-- Table to store user cluster assignments
CREATE TABLE IF NOT EXISTS user_clusters (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  cluster_id INTEGER NOT NULL DEFAULT 0,
  features JSONB, -- Store extracted user features for clustering
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT user_clusters_user_id_fkey 
    FOREIGN KEY (user_id) 
    REFERENCES users(user_id) 
    ON DELETE CASCADE
);

-- Index for faster cluster lookups
CREATE INDEX IF NOT EXISTS idx_user_clusters_cluster_id ON user_clusters(cluster_id);
CREATE INDEX IF NOT EXISTS idx_user_clusters_user_id ON user_clusters(user_id);

-- Table to store FAQs generated for each cluster
CREATE TABLE IF NOT EXISTS cluster_faqs (
  id BIGSERIAL PRIMARY KEY,
  cluster_id INTEGER NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT,
  frequency INTEGER DEFAULT 0, -- How many times this FAQ appears in cluster
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(cluster_id, question)
);

-- Index for faster FAQ lookups
CREATE INDEX IF NOT EXISTS idx_cluster_faqs_cluster_id ON cluster_faqs(cluster_id);
CREATE INDEX IF NOT EXISTS idx_cluster_faqs_category ON cluster_faqs(category);

-- Table to track FAQ interactions (for analytics and improvement)
CREATE TABLE IF NOT EXISTS faq_interactions (
  id BIGSERIAL PRIMARY KEY,
  faq_id TEXT NOT NULL, -- Can be cluster_faqs.id or default FAQ ID
  user_id TEXT NOT NULL,
  action TEXT NOT NULL DEFAULT 'view', -- 'view', 'expand', 'use', 'dismiss'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT faq_interactions_user_id_fkey 
    FOREIGN KEY (user_id) 
    REFERENCES users(user_id) 
    ON DELETE CASCADE
);

-- Index for analytics queries
CREATE INDEX IF NOT EXISTS idx_faq_interactions_faq_id ON faq_interactions(faq_id);
CREATE INDEX IF NOT EXISTS idx_faq_interactions_user_id ON faq_interactions(user_id);
CREATE INDEX IF NOT EXISTS idx_faq_interactions_action ON faq_interactions(action);
CREATE INDEX IF NOT EXISTS idx_faq_interactions_created_at ON faq_interactions(created_at);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to auto-update updated_at
DROP TRIGGER IF EXISTS update_user_clusters_updated_at ON user_clusters;
CREATE TRIGGER update_user_clusters_updated_at
  BEFORE UPDATE ON user_clusters
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_cluster_faqs_updated_at ON cluster_faqs;
CREATE TRIGGER update_cluster_faqs_updated_at
  BEFORE UPDATE ON cluster_faqs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE user_clusters ENABLE ROW LEVEL SECURITY;
ALTER TABLE cluster_faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE faq_interactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_clusters
DROP POLICY IF EXISTS "Users can view their own cluster assignment" ON user_clusters;
CREATE POLICY "Users can view their own cluster assignment"
  ON user_clusters FOR SELECT
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "System can manage user clusters" ON user_clusters;
CREATE POLICY "System can manage user clusters"
  ON user_clusters FOR ALL
  USING (true)
  WITH CHECK (true);

-- RLS Policies for cluster_faqs (all users can view FAQs)
DROP POLICY IF EXISTS "Users can view cluster FAQs" ON cluster_faqs;
CREATE POLICY "Users can view cluster FAQs"
  ON cluster_faqs FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "System can manage cluster FAQs" ON cluster_faqs;
CREATE POLICY "System can manage cluster FAQs"
  ON cluster_faqs FOR ALL
  USING (true)
  WITH CHECK (true);

-- RLS Policies for faq_interactions
DROP POLICY IF EXISTS "Users can insert their own FAQ interactions" ON faq_interactions;
CREATE POLICY "Users can insert their own FAQ interactions"
  ON faq_interactions FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can view their own FAQ interactions" ON faq_interactions;
CREATE POLICY "Users can view their own FAQ interactions"
  ON faq_interactions FOR SELECT
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "System can view all FAQ interactions" ON faq_interactions;
CREATE POLICY "System can view all FAQ interactions"
  ON faq_interactions FOR SELECT
  USING (true);

COMMENT ON TABLE user_clusters IS 'Stores user cluster assignments based on ticket patterns for personalized FAQ recommendations';
COMMENT ON TABLE cluster_faqs IS 'Stores frequently asked questions generated for each user cluster';
COMMENT ON TABLE faq_interactions IS 'Tracks user interactions with FAQs for analytics and improvement';

