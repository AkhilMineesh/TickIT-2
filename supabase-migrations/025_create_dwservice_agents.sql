-- DWService Agents and Installation Codes
-- Stores DWService agent information and installation codes for remote support

-- Table: dwservice_agents
-- Stores DWService agent information linked to tickets
CREATE TABLE IF NOT EXISTS dwservice_agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Agent Information
  agent_name TEXT NOT NULL, -- Name/identifier for the agent
  installation_code TEXT NOT NULL UNIQUE, -- Unique installation code from DWService dashboard
  device_name TEXT, -- Device name (populated after installation)
  device_status TEXT DEFAULT 'pending' CHECK (device_status IN ('pending', 'installing', 'available', 'offline', 'in_use')),
  
  -- Ticket Association
  ticket_id INTEGER, -- Associated ticket ID (can be null if not yet assigned)
  ticket_source TEXT DEFAULT 'glpi' CHECK (ticket_source IN ('glpi', 'sap')),
  
  -- User Information
  assigned_to_user_id TEXT, -- User who will install the agent (requester)
  assigned_by_user_id TEXT, -- Support staff who assigned the code
  
  -- Metadata
  notes TEXT, -- Additional notes
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_connected_at TIMESTAMPTZ, -- When device was last connected
  
  -- Indexes
  CONSTRAINT fk_assigned_to_user FOREIGN KEY (assigned_to_user_id) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT fk_assigned_by_user FOREIGN KEY (assigned_by_user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_dwservice_agents_ticket ON dwservice_agents(ticket_id, ticket_source);
CREATE INDEX IF NOT EXISTS idx_dwservice_agents_installation_code ON dwservice_agents(installation_code);
CREATE INDEX IF NOT EXISTS idx_dwservice_agents_status ON dwservice_agents(device_status);
CREATE INDEX IF NOT EXISTS idx_dwservice_agents_assigned_to ON dwservice_agents(assigned_to_user_id);
CREATE INDEX IF NOT EXISTS idx_dwservice_agents_created_at ON dwservice_agents(created_at DESC);

-- Table: dwservice_connection_logs
-- Logs all remote support connections
CREATE TABLE IF NOT EXISTS dwservice_connection_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Agent and Ticket Info
  agent_id UUID NOT NULL REFERENCES dwservice_agents(id) ON DELETE CASCADE,
  ticket_id INTEGER NOT NULL,
  ticket_source TEXT DEFAULT 'glpi',
  
  -- Connection Info
  connected_by_user_id TEXT NOT NULL, -- Support staff who connected
  connection_started_at TIMESTAMPTZ DEFAULT NOW(),
  connection_ended_at TIMESTAMPTZ,
  duration_seconds INTEGER, -- Calculated duration
  
  -- Status
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'terminated', 'failed')),
  
  -- Metadata
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_dwservice_logs_agent ON dwservice_connection_logs(agent_id);
CREATE INDEX IF NOT EXISTS idx_dwservice_logs_ticket ON dwservice_connection_logs(ticket_id, ticket_source);
CREATE INDEX IF NOT EXISTS idx_dwservice_logs_connected_by ON dwservice_connection_logs(connected_by_user_id);
CREATE INDEX IF NOT EXISTS idx_dwservice_logs_started_at ON dwservice_connection_logs(connection_started_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE dwservice_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE dwservice_connection_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (for re-running migration)
DROP POLICY IF EXISTS "Support staff can view agents" ON dwservice_agents;
DROP POLICY IF EXISTS "Support staff can create agents" ON dwservice_agents;
DROP POLICY IF EXISTS "Support staff can update agents" ON dwservice_agents;
DROP POLICY IF EXISTS "Support staff can view logs" ON dwservice_connection_logs;
DROP POLICY IF EXISTS "Support staff can create logs" ON dwservice_connection_logs;

-- RLS Policies for dwservice_agents
-- Support employees (software, hardware, network teams) and admins can view all agents
-- Based on users table schema: role must match database constraint values
CREATE POLICY "Support staff can view agents" ON dwservice_agents
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.user_id = auth.uid()::text
      AND users.role IN ('support employee', 'admin', 'super admin')
    )
  );

-- Support employees and admins can create agents
CREATE POLICY "Support staff can create agents" ON dwservice_agents
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.user_id = auth.uid()::text
      AND users.role IN ('support employee', 'admin', 'super admin')
    )
  );

-- Support employees and admins can update agents
CREATE POLICY "Support staff can update agents" ON dwservice_agents
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.user_id = auth.uid()::text
      AND users.role IN ('support employee', 'admin', 'super admin')
    )
  );

-- RLS Policies for dwservice_connection_logs
-- Support employees (software, hardware, network teams) and admins can view logs
CREATE POLICY "Support staff can view logs" ON dwservice_connection_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.user_id = auth.uid()::text
      AND users.role IN ('support employee', 'admin', 'super admin')
    )
  );

-- Support employees and admins can create logs
CREATE POLICY "Support staff can create logs" ON dwservice_connection_logs
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.user_id = auth.uid()::text
      AND users.role IN ('support employee', 'admin', 'super admin')
    )
  );

