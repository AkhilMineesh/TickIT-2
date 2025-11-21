-- SLA Engine Database Schema
-- Run this migration in your Supabase SQL editor

-- Table: sla_definitions
-- Stores SLA rules and configurations
CREATE TABLE IF NOT EXISTS sla_definitions (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  
  -- SLA Time Rules (in minutes)
  response_time INTEGER NOT NULL, -- Time to first response
  resolution_time INTEGER NOT NULL, -- Time to resolution
  
  -- Conditions for when this SLA applies
  priority_min INTEGER DEFAULT 1,
  priority_max INTEGER DEFAULT 6,
  urgency_min INTEGER DEFAULT 1,
  urgency_max INTEGER DEFAULT 5,
  impact_min INTEGER DEFAULT 1,
  impact_max INTEGER DEFAULT 5,
  category_ids INTEGER[], -- Array of category IDs this SLA applies to
  type_ids INTEGER[], -- Array of ticket type IDs (1=Incident, 2=Request)
  
  -- Business hours (24-hour format)
  business_hours_start INTEGER DEFAULT 9, -- 9 AM
  business_hours_end INTEGER DEFAULT 17, -- 5 PM
  business_days INTEGER[] DEFAULT ARRAY[1,2,3,4,5], -- Monday-Friday (1=Monday, 7=Sunday)
  
  -- Alert thresholds (percentage of time remaining)
  warning_threshold INTEGER DEFAULT 20, -- Alert when 20% time remaining
  critical_threshold INTEGER DEFAULT 10, -- Alert when 10% time remaining
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: sla_tracking
-- Tracks SLA status for each ticket
CREATE TABLE IF NOT EXISTS sla_tracking (
  id BIGSERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL, -- References ticket_details.id
  sla_definition_id BIGINT REFERENCES sla_definitions(id) ON DELETE SET NULL,
  
  -- Time tracking
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  response_deadline TIMESTAMPTZ,
  resolution_deadline TIMESTAMPTZ,
  responded_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  
  -- Status tracking
  response_status VARCHAR(50) DEFAULT 'pending', -- pending, met, breached
  resolution_status VARCHAR(50) DEFAULT 'pending', -- pending, met, breached
  
  -- Time calculations (in minutes)
  time_elapsed INTEGER DEFAULT 0, -- Total time elapsed
  time_remaining_response INTEGER,
  time_remaining_resolution INTEGER,
  business_time_elapsed INTEGER DEFAULT 0, -- Only business hours
  
  -- Last check timestamp
  last_checked_at TIMESTAMPTZ DEFAULT NOW(),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(ticket_id)
);

-- Table: sla_alerts
-- Stores alert history
CREATE TABLE IF NOT EXISTS sla_alerts (
  id BIGSERIAL PRIMARY KEY,
  sla_tracking_id BIGINT REFERENCES sla_tracking(id) ON DELETE CASCADE,
  ticket_id INTEGER NOT NULL,
  
  alert_type VARCHAR(50) NOT NULL, -- warning, critical, breached
  alert_category VARCHAR(50) NOT NULL, -- response, resolution
  message TEXT NOT NULL,
  
  -- Alert status
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by VARCHAR(255),
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_sla_tracking_ticket_id ON sla_tracking(ticket_id);
CREATE INDEX IF NOT EXISTS idx_sla_tracking_status ON sla_tracking(response_status, resolution_status);
CREATE INDEX IF NOT EXISTS idx_sla_tracking_deadlines ON sla_tracking(response_deadline, resolution_deadline);
CREATE INDEX IF NOT EXISTS idx_sla_alerts_ticket_id ON sla_alerts(ticket_id);
CREATE INDEX IF NOT EXISTS idx_sla_alerts_sent_at ON sla_alerts(sent_at);
CREATE INDEX IF NOT EXISTS idx_sla_definitions_active ON sla_definitions(is_active);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_sla_definitions_updated_at BEFORE UPDATE ON sla_definitions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sla_tracking_updated_at BEFORE UPDATE ON sla_tracking
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default SLA definitions
-- NOTE: Using very short times (2 min response, 4 min resolution) for quick testing
-- Update these values in production to match your actual SLA requirements
INSERT INTO sla_definitions (name, description, response_time, resolution_time, priority_min, priority_max, urgency_min, urgency_max, impact_min, impact_max)
VALUES
  ('Standard SLA', 'Standard SLA for regular tickets (TEST: 2min response, 4min resolution)', 2, 4, 1, 6, 1, 5, 1, 5),
  ('High Priority SLA', 'Faster SLA for high priority tickets (TEST: 2min response, 4min resolution)', 2, 4, 4, 6, 4, 5, 4, 5),
  ('Critical SLA', 'Immediate response for critical issues (TEST: 2min response, 4min resolution)', 2, 4, 5, 6, 5, 5, 5, 5)
ON CONFLICT DO NOTHING;

