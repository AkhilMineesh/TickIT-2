-- Migration: Add embeddings column to knowledge_base_articles for vector search
-- This enables semantic search using OpenAI embeddings

-- Enable pgvector extension if not already enabled
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding column to knowledge_base_articles table
-- Using vector(1536) for OpenAI text-embedding-3-small model (1536 dimensions)
-- For text-embedding-ada-002, use vector(1536)
-- For text-embedding-3-large, use vector(3072)
ALTER TABLE knowledge_base_articles 
ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- Create index for vector similarity search using cosine distance
-- This enables fast similarity searches
-- Note: ivfflat index requires at least some data to be effective
-- For small datasets (< 1000 rows), you might want to use a different index type
-- or no index at all (sequential scan might be faster for small datasets)
CREATE INDEX IF NOT EXISTS idx_kb_articles_embedding 
ON knowledge_base_articles 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

COMMENT ON COLUMN knowledge_base_articles.embedding IS 'OpenAI embedding vector for semantic search (1536 dimensions for text-embedding-3-small)';

