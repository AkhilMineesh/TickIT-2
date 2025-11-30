-- ============================================
-- Chat System Database Schema
-- ============================================
-- This script creates tables for chat sessions and messages
-- Run this in your Supabase SQL Editor

-- ============================================
-- 1. Chat Sessions Table
-- ============================================
CREATE TABLE IF NOT EXISTS chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL, -- References users.user_id
    title TEXT NOT NULL DEFAULT 'New Chat',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE NULL, -- Soft delete
    
    -- Indexes for better query performance
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_updated_at ON chat_sessions(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_deleted_at ON chat_sessions(deleted_at) WHERE deleted_at IS NULL;

-- ============================================
-- 2. Chat Messages Table
-- ============================================
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL, -- References chat_sessions.id
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}', -- For storing kb_articles, kb_query, etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Foreign key and indexes
    CONSTRAINT fk_session FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_created ON chat_messages(session_id, created_at);

-- ============================================
-- 3. Function to update updated_at timestamp
-- ============================================
CREATE OR REPLACE FUNCTION update_chat_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE chat_sessions
    SET updated_at = NOW()
    WHERE id = NEW.session_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at when messages are added
CREATE TRIGGER trigger_update_chat_sessions_updated_at
    AFTER INSERT ON chat_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_chat_sessions_updated_at();

-- ============================================
-- 4. Row Level Security (RLS) Policies
-- ============================================

-- Enable RLS on chat_sessions
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own chat sessions
CREATE POLICY "Users can view their own chat sessions"
    ON chat_sessions
    FOR SELECT
    USING (auth.uid()::text = user_id OR user_id = (SELECT user_id FROM users WHERE id = auth.uid()));

-- Policy: Users can create their own chat sessions
CREATE POLICY "Users can create their own chat sessions"
    ON chat_sessions
    FOR INSERT
    WITH CHECK (auth.uid()::text = user_id OR user_id = (SELECT user_id FROM users WHERE id = auth.uid()));

-- Policy: Users can update their own chat sessions
CREATE POLICY "Users can update their own chat sessions"
    ON chat_sessions
    FOR UPDATE
    USING (auth.uid()::text = user_id OR user_id = (SELECT user_id FROM users WHERE id = auth.uid()));

-- Policy: Users can delete their own chat sessions (soft delete)
CREATE POLICY "Users can delete their own chat sessions"
    ON chat_sessions
    FOR DELETE
    USING (auth.uid()::text = user_id OR user_id = (SELECT user_id FROM users WHERE id = auth.uid()));

-- Enable RLS on chat_messages
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view messages from their own sessions
CREATE POLICY "Users can view messages from their own sessions"
    ON chat_messages
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM chat_sessions
            WHERE chat_sessions.id = chat_messages.session_id
            AND (chat_sessions.user_id = auth.uid()::text OR chat_sessions.user_id = (SELECT user_id FROM users WHERE id = auth.uid()))
        )
    );

-- Policy: Users can create messages in their own sessions
CREATE POLICY "Users can create messages in their own sessions"
    ON chat_messages
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM chat_sessions
            WHERE chat_sessions.id = chat_messages.session_id
            AND (chat_sessions.user_id = auth.uid()::text OR chat_sessions.user_id = (SELECT user_id FROM users WHERE id = auth.uid()))
        )
    );

-- Policy: Users can update messages in their own sessions
CREATE POLICY "Users can update messages in their own sessions"
    ON chat_messages
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM chat_sessions
            WHERE chat_sessions.id = chat_messages.session_id
            AND (chat_sessions.user_id = auth.uid()::text OR chat_sessions.user_id = (SELECT user_id FROM users WHERE id = auth.uid()))
        )
    );

-- Policy: Users can delete messages in their own sessions
CREATE POLICY "Users can delete messages in their own sessions"
    ON chat_messages
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM chat_sessions
            WHERE chat_sessions.id = chat_messages.session_id
            AND (chat_sessions.user_id = auth.uid()::text OR chat_sessions.user_id = (SELECT user_id FROM users WHERE id = auth.uid()))
        )
    );

-- ============================================
-- 5. Helper Functions
-- ============================================

-- Function to get user's chat sessions with message count
CREATE OR REPLACE FUNCTION get_user_chat_sessions(p_user_id TEXT)
RETURNS TABLE (
    id UUID,
    user_id TEXT,
    title TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    message_count BIGINT,
    last_message_preview TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        cs.id,
        cs.user_id,
        cs.title,
        cs.created_at,
        cs.updated_at,
        COUNT(cm.id)::BIGINT as message_count,
        (
            SELECT content 
            FROM chat_messages 
            WHERE session_id = cs.id 
            ORDER BY created_at DESC 
            LIMIT 1
        ) as last_message_preview
    FROM chat_sessions cs
    LEFT JOIN chat_messages cm ON cm.session_id = cs.id
    WHERE cs.user_id = p_user_id
    AND cs.deleted_at IS NULL
    GROUP BY cs.id, cs.user_id, cs.title, cs.created_at, cs.updated_at
    ORDER BY cs.updated_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to soft delete a chat session
CREATE OR REPLACE FUNCTION soft_delete_chat_session(p_session_id UUID, p_user_id TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE chat_sessions
    SET deleted_at = NOW()
    WHERE id = p_session_id
    AND user_id = p_user_id
    AND deleted_at IS NULL;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 6. Example Queries for Reference
-- ============================================

-- Get all sessions for a user:
-- SELECT * FROM get_user_chat_sessions('your_user_id');

-- Get messages for a session:
-- SELECT * FROM chat_messages 
-- WHERE session_id = 'session-uuid' 
-- ORDER BY created_at ASC;

-- Create a new session:
-- INSERT INTO chat_sessions (user_id, title) 
-- VALUES ('your_user_id', 'New Chat') 
-- RETURNING *;

-- Add a message to a session:
-- INSERT INTO chat_messages (session_id, role, content, metadata)
-- VALUES ('session-uuid', 'user', 'Hello!', '{}')
-- RETURNING *;

-- Soft delete a session:
-- SELECT soft_delete_chat_session('session-uuid', 'your_user_id');

-- Hard delete a session (and all its messages via cascade):
-- DELETE FROM chat_sessions WHERE id = 'session-uuid';

-- ============================================
-- END OF SCRIPT
-- ============================================

