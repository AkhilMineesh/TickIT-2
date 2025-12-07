-- ============================================================================
-- IT Knowledge Base Articles Table Schema
-- Comprehensive schema for IT ticketing system knowledge base documentation
-- ============================================================================

-- Drop existing table if starting from scratch
DROP TABLE IF EXISTS public.it_knowledge_base_articles CASCADE;

-- Create the main knowledge base articles table
CREATE TABLE public.it_knowledge_base_articles (
  -- Primary identification
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NULL,
  
  -- Core content
  content TEXT NOT NULL,
  
  -- Problem identification
  symptoms TEXT[] NULL, -- Array of symptom descriptions
  error_messages TEXT[] NULL, -- Array of error messages/codes encountered
  affected_users_scope TEXT NULL, -- Description of who/what is affected
  
  -- Environment & system details (stored as JSONB for flexibility)
  environment_details JSONB NULL, -- {os_versions, software_versions, network_env, device_info, user_role, etc.}
  
  -- Troubleshooting history
  troubleshooting_history JSONB NULL, -- Array of {attempt, result, timestamp, diagnostic_steps}
  failed_approaches TEXT[] NULL, -- Quick reference of what didn't work
  
  -- Root cause analysis
  root_cause TEXT NULL,
  contributing_factors TEXT[] NULL,
  technical_explanation TEXT NULL,
  
  -- Resolution
  solution_steps JSONB NULL, -- Array of {step_number, description, command/script, screenshot_url}
  verification_steps TEXT NULL, -- How to confirm resolution
  
  -- Conversation analysis summary
  user_reported_issue TEXT NULL, -- Initial problem description from ticket
  support_interaction_summary TEXT NULL, -- Key points from conversation
  resolution_path TEXT NULL, -- How the solution was reached
  user_confirmation TEXT NULL, -- User's confirmation of resolution
  source_ticket_id INTEGER NULL, -- Reference to original ticket
  
  -- Prevention & best practices
  prevention_measures TEXT NULL,
  best_practices TEXT NULL,
  monitoring_alerts TEXT NULL,
  proactive_steps TEXT NULL,
  
  -- Related information
  related_article_ids UUID[] NULL, -- Array of related KB article IDs
  related_ticket_ids INTEGER[] NULL, -- Array of related ticket IDs
  external_resources JSONB NULL, -- Array of {title, url, description}
  prerequisites TEXT NULL, -- Required knowledge or setup
  
  -- Metadata & categorization
  category TEXT NULL, -- Network, Software, Hardware, Account, Security, General
  tags TEXT[] NULL,
  status TEXT NULL DEFAULT 'draft'::TEXT,
  priority_level TEXT NULL, -- Critical, High, Medium, Low
  complexity TEXT NULL, -- Simple, Moderate, Complex
  target_audience TEXT[] NULL, -- Employee, Support, Admin
  
  -- Analytics & feedback
  view_count INTEGER DEFAULT 0,
  helpful_feedback_count INTEGER DEFAULT 0,
  not_helpful_feedback_count INTEGER DEFAULT 0,
  last_viewed_at TIMESTAMP WITH TIME ZONE NULL,
  
  -- Vector embedding for semantic search
  embedding public.vector NULL,
  
  -- Audit fields
  created_by UUID NULL,
  updated_by UUID NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
  reviewed_at TIMESTAMP WITH TIME ZONE NULL,
  review_due_date TIMESTAMP WITH TIME ZONE NULL,
  
  -- Constraints
  CONSTRAINT it_kb_articles_pkey PRIMARY KEY (id),
  CONSTRAINT it_kb_articles_created_by_fkey FOREIGN KEY (created_by) 
    REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT it_kb_articles_updated_by_fkey FOREIGN KEY (updated_by) 
    REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT it_kb_articles_status_check CHECK (
    status = ANY (ARRAY['published'::TEXT, 'draft'::TEXT, 'archived'::TEXT])
  ),
  CONSTRAINT it_kb_articles_priority_check CHECK (
    priority_level = ANY (ARRAY['Critical'::TEXT, 'High'::TEXT, 'Medium'::TEXT, 'Low'::TEXT]) 
    OR priority_level IS NULL
  ),
  CONSTRAINT it_kb_articles_complexity_check CHECK (
    complexity = ANY (ARRAY['Simple'::TEXT, 'Moderate'::TEXT, 'Complex'::TEXT]) 
    OR complexity IS NULL
  ),
  CONSTRAINT it_kb_articles_view_count_check CHECK (view_count >= 0),
  CONSTRAINT it_kb_articles_helpful_feedback_check CHECK (helpful_feedback_count >= 0),
  CONSTRAINT it_kb_articles_not_helpful_feedback_check CHECK (not_helpful_feedback_count >= 0)
) TABLESPACE pg_default;

-- ============================================================================
-- Indexes for Performance
-- ============================================================================

-- Status index (filtered for published articles)
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_status 
  ON public.it_knowledge_base_articles 
  USING btree (status) 
  TABLESPACE pg_default
  WHERE (status = 'published'::TEXT);

-- Category index
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_category 
  ON public.it_knowledge_base_articles 
  USING btree (category) 
  TABLESPACE pg_default;

-- Tags index (GIN for array searches)
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_tags 
  ON public.it_knowledge_base_articles 
  USING gin (tags) 
  TABLESPACE pg_default;

-- Created at index (for sorting by date)
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_created_at 
  ON public.it_knowledge_base_articles 
  USING btree (created_at DESC) 
  TABLESPACE pg_default;

-- Priority index
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_priority 
  ON public.it_knowledge_base_articles 
  USING btree (priority_level) 
  TABLESPACE pg_default;

-- Complexity index
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_complexity 
  ON public.it_knowledge_base_articles 
  USING btree (complexity) 
  TABLESPACE pg_default;

-- Source ticket ID index (for linking back to tickets)
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_source_ticket 
  ON public.it_knowledge_base_articles 
  USING btree (source_ticket_id) 
  TABLESPACE pg_default
  WHERE source_ticket_id IS NOT NULL;

-- Related article IDs index (GIN for array searches)
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_related_articles 
  ON public.it_knowledge_base_articles 
  USING gin (related_article_ids) 
  TABLESPACE pg_default
  WHERE related_article_ids IS NOT NULL;

-- Related ticket IDs index (GIN for array searches)
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_related_tickets 
  ON public.it_knowledge_base_articles 
  USING gin (related_ticket_ids) 
  TABLESPACE pg_default
  WHERE related_ticket_ids IS NOT NULL;

-- Full-text search index
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_fts 
  ON public.it_knowledge_base_articles 
  USING gin (
    to_tsvector(
      'english'::regconfig,
      (
        (
          (
            (COALESCE(title, ''::TEXT) || ' '::TEXT) || COALESCE(content, ''::TEXT)
          ) || ' '::TEXT
        ) || COALESCE(summary, ''::TEXT)
      )
    )
  ) 
  TABLESPACE pg_default;

-- Vector embedding index for semantic search
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_embedding 
  ON public.it_knowledge_base_articles 
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100) 
  TABLESPACE pg_default
  WHERE embedding IS NOT NULL;

-- JSONB indexes for common queries
CREATE INDEX IF NOT EXISTS idx_it_kb_articles_env_details 
  ON public.it_knowledge_base_articles 
  USING gin (environment_details) 
  TABLESPACE pg_default
  WHERE environment_details IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_it_kb_articles_troubleshooting 
  ON public.it_knowledge_base_articles 
  USING gin (troubleshooting_history) 
  TABLESPACE pg_default
  WHERE troubleshooting_history IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_it_kb_articles_solution_steps 
  ON public.it_knowledge_base_articles 
  USING gin (solution_steps) 
  TABLESPACE pg_default
  WHERE solution_steps IS NOT NULL;

-- ============================================================================
-- Trigger Function for Updated At
-- ============================================================================

-- Create or replace the trigger function
CREATE OR REPLACE FUNCTION update_it_kb_article_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_update_it_kb_article_updated_at 
  ON public.it_knowledge_base_articles;

CREATE TRIGGER trigger_update_it_kb_article_updated_at
  BEFORE UPDATE ON public.it_knowledge_base_articles
  FOR EACH ROW
  EXECUTE FUNCTION update_it_kb_article_updated_at();

-- ============================================================================
-- Trigger Function for View Count Tracking
-- ============================================================================

-- Function to update last_viewed_at when view_count changes
CREATE OR REPLACE FUNCTION update_it_kb_article_last_viewed()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.view_count > OLD.view_count THEN
    NEW.last_viewed_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_update_it_kb_article_last_viewed 
  ON public.it_knowledge_base_articles;

CREATE TRIGGER trigger_update_it_kb_article_last_viewed
  BEFORE UPDATE ON public.it_knowledge_base_articles
  FOR EACH ROW
  WHEN (NEW.view_count IS DISTINCT FROM OLD.view_count)
  EXECUTE FUNCTION update_it_kb_article_last_viewed();

-- ============================================================================
-- Row Level Security (RLS) Policies
-- ============================================================================

-- Enable RLS
ALTER TABLE public.it_knowledge_base_articles ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read published articles
CREATE POLICY "Published articles are viewable by everyone"
  ON public.it_knowledge_base_articles
  FOR SELECT
  USING (status = 'published');

-- Policy: Authenticated users can read draft/archived articles (adjust based on your needs)
CREATE POLICY "Authenticated users can view all articles"
  ON public.it_knowledge_base_articles
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Only authenticated users can insert
CREATE POLICY "Authenticated users can create articles"
  ON public.it_knowledge_base_articles
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Policy: Users can update their own articles or if they have admin role
CREATE POLICY "Users can update their own articles or admins can update any"
  ON public.it_knowledge_base_articles
  FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid() 
    OR EXISTS (
      SELECT 1 FROM auth.users 
      WHERE id = auth.uid() 
      AND raw_user_meta_data->>'role' = 'admin'
    )
  );

-- Policy: Users can delete their own articles or admins can delete any
CREATE POLICY "Users can delete their own articles or admins can delete any"
  ON public.it_knowledge_base_articles
  FOR DELETE
  TO authenticated
  USING (
    created_by = auth.uid() 
    OR EXISTS (
      SELECT 1 FROM auth.users 
      WHERE id = auth.uid() 
      AND raw_user_meta_data->>'role' = 'admin'
    )
  );

-- ============================================================================
-- Comments for Documentation
-- ============================================================================

COMMENT ON TABLE public.it_knowledge_base_articles IS 
  'Comprehensive IT knowledge base articles for ticketing system documentation';

COMMENT ON COLUMN public.it_knowledge_base_articles.environment_details IS 
  'JSONB object containing: {os_versions: string[], software_versions: string[], network_env: string, device_info: string, user_role: string}';

COMMENT ON COLUMN public.it_knowledge_base_articles.troubleshooting_history IS 
  'JSONB array of: [{attempt: string, result: string, timestamp: string, diagnostic_steps: string[]}]';

COMMENT ON COLUMN public.it_knowledge_base_articles.solution_steps IS 
  'JSONB array of: [{step_number: int, description: string, command_script: string, screenshot_url: string}]';

COMMENT ON COLUMN public.it_knowledge_base_articles.external_resources IS 
  'JSONB array of: [{title: string, url: string, description: string}]';

-- ============================================================================
-- End of Schema
-- ============================================================================

