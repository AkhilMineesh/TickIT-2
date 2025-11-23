-- Migration: Create RPC function for vector similarity search
-- This function enables efficient vector search using pgvector

-- Function to match knowledge base articles by embedding similarity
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
  FROM knowledge_base_articles kb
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
COMMENT ON FUNCTION match_kb_articles IS 'Vector similarity search for knowledge base articles using cosine distance';

