-- Migration: Remove analytics columns from knowledge_base_articles table
-- Removes view_count, helpful_count, and not_helpful_count columns
-- Also removes related triggers and functions

-- Drop the trigger that auto-increments view count
DROP TRIGGER IF EXISTS trigger_increment_kb_view_count ON knowledge_base_interactions;

-- Drop the function that increments view count
DROP FUNCTION IF EXISTS increment_kb_article_view_count();

-- Drop the analytics columns from knowledge_base_articles table
ALTER TABLE knowledge_base_articles 
  DROP COLUMN IF EXISTS view_count,
  DROP COLUMN IF EXISTS helpful_count,
  DROP COLUMN IF EXISTS not_helpful_count;

COMMENT ON TABLE knowledge_base_articles IS 'Knowledge base articles for self-service support (analytics removed - use knowledge_base_interactions table for analytics)';

