-- Migration: Create agent_devices and agent_tasks tables
-- This enables the mini-agent system for remote script execution on user machines

-- Table: agent_devices
-- Stores registered devices/agents that can execute tasks
CREATE TABLE IF NOT EXISTS agent_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT UNIQUE NOT NULL, -- Unique identifier for the device (e.g., PC-NAME, MAC address)
  device_name TEXT, -- Human-readable device name
  os_info JSONB, -- OS version, architecture, etc.
  last_seen_at TIMESTAMPTZ DEFAULT NOW(), -- Last time agent polled for tasks
  status TEXT DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'busy')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: agent_tasks
-- Stores tasks to be executed by agents
CREATE TABLE IF NOT EXISTS agent_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT NOT NULL REFERENCES agent_devices(device_id) ON DELETE CASCADE,
  ticket_id TEXT, -- Optional: Link to ticket if task is related to a ticket
  ticket_source TEXT DEFAULT 'glpi', -- 'glpi' or 'sap'
  task_type TEXT NOT NULL, -- 'powershell', 'cmd', 'script'
  command TEXT NOT NULL, -- The command/script to execute
  parameters JSONB, -- Optional parameters for the command
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled', 'awaiting_confirmation')),
  requires_user_confirmation BOOLEAN DEFAULT true, -- Require user approval on target device
  user_confirmed BOOLEAN DEFAULT false, -- Whether user has confirmed execution
  created_by_user_id TEXT REFERENCES users(user_id) ON DELETE SET NULL, -- Support/admin who created the task
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  result_output TEXT, -- Console output from execution
  result_error TEXT, -- Error message if failed
  result_exit_code INTEGER, -- Exit code from command
  execution_time_ms INTEGER -- Execution time in milliseconds
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_agent_tasks_device_id ON agent_tasks(device_id);
CREATE INDEX IF NOT EXISTS idx_agent_tasks_status ON agent_tasks(status);
CREATE INDEX IF NOT EXISTS idx_agent_tasks_ticket ON agent_tasks(ticket_id, ticket_source);
CREATE INDEX IF NOT EXISTS idx_agent_tasks_created_at ON agent_tasks(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_devices_device_id ON agent_devices(device_id);
CREATE INDEX IF NOT EXISTS idx_agent_devices_status ON agent_devices(status);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_agent_devices_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_agent_devices_updated_at
  BEFORE UPDATE ON agent_devices
  FOR EACH ROW
  EXECUTE FUNCTION update_agent_devices_updated_at();

-- RLS Policies
ALTER TABLE agent_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_tasks ENABLE ROW LEVEL SECURITY;

-- Policy: Agents can read their own device info and pending tasks
CREATE POLICY "Agents can read their own device"
  ON agent_devices FOR SELECT
  USING (true); -- Agents use device_id for auth, not user auth

CREATE POLICY "Agents can update their own device status"
  ON agent_devices FOR UPDATE
  USING (true); -- Agents use device_id for auth

-- Policy: Agents can read pending tasks for their device
CREATE POLICY "Agents can read their tasks"
  ON agent_tasks FOR SELECT
  USING (true); -- Filtered by device_id in API

-- Policy: Agents can update task status and results
CREATE POLICY "Agents can update their tasks"
  ON agent_tasks FOR UPDATE
  USING (true); -- Filtered by device_id in API

-- Policy: Support/admin users can create tasks
CREATE POLICY "Support users can create tasks"
  ON agent_tasks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.user_id = auth.uid()::text
      AND users.role IN ('support employee', 'admin', 'super admin')
    )
  );

-- Policy: Support/admin users can view all tasks
CREATE POLICY "Support users can view tasks"
  ON agent_tasks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.user_id = auth.uid()::text
      AND users.role IN ('support employee', 'admin', 'super admin')
    )
  );

-- Policy: Support/admin users can view all devices
CREATE POLICY "Support users can view devices"
  ON agent_devices FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.user_id = auth.uid()::text
      AND users.role IN ('support employee', 'admin', 'super admin')
    )
  );

-- Comments
COMMENT ON TABLE agent_devices IS 'Registered devices/agents that can execute remote tasks';
COMMENT ON TABLE agent_tasks IS 'Tasks to be executed by agents on user machines';
COMMENT ON COLUMN agent_tasks.task_type IS 'Type of task: powershell, cmd, or script';
COMMENT ON COLUMN agent_tasks.command IS 'The command or script to execute';
COMMENT ON COLUMN agent_tasks.parameters IS 'Optional JSON parameters for the command';

