-- =====================================================
-- Fix Knowledge Base Vector Search RPC Function
-- =====================================================
-- Problem: RPC function match_kb_articles queries from 
--          'knowledge_base_articles' but table is 'knowledge_articles'
-- Solution: Update function to query from correct table
-- =====================================================

-- Update the RPC function to use the correct table name
CREATE OR REPLACE FUNCTION match_kb_articles(
  query_embedding vector(1536),
  match_threshold float DEFAULT 0.5,
  match_count int DEFAULT 5,
  category_filter text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  title text,
  summary text,
  content text,
  category text,
  tags text[],
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    kb.id,
    kb.title,
    kb.summary,
    kb.content,
    kb.category,
    kb.tags,
    1 - (kb.embedding <=> query_embedding) as similarity
  FROM knowledge_articles kb
  WHERE 
    kb.status = 'published'
    AND kb.embedding IS NOT NULL
    AND (category_filter IS NULL OR kb.category = category_filter)
    AND (1 - (kb.embedding <=> query_embedding)) >= match_threshold
  ORDER BY kb.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Add comment
COMMENT ON FUNCTION match_kb_articles IS 'Vector similarity search for knowledge base articles using cosine distance. Queries from knowledge_articles table.';

-- =====================================================
-- Verification Query
-- =====================================================
-- Run this to verify the function works correctly:
-- SELECT * FROM match_kb_articles(
--   (SELECT embedding FROM knowledge_articles WHERE embedding IS NOT NULL LIMIT 1),
--   0.3,
--   5,
--   NULL
-- );
-- =====================================================

