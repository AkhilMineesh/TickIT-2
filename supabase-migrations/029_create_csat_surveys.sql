-- CSAT (Customer Satisfaction) System
-- Stores customer satisfaction surveys and feedback

-- Table: csat_surveys
-- Stores CSAT survey responses
CREATE TABLE IF NOT EXISTS csat_surveys (
  id BIGSERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL, -- References ticket_details.id or solman_tickets.id
  ticket_type TEXT NOT NULL CHECK (ticket_type IN ('glpi', 'sap')),
  
  -- Survey response
  rating INTEGER CHECK (rating >= 1 AND rating <= 5), -- 1-5 star rating (nullable until user responds)
  feedback_text TEXT, -- Optional text feedback
  nps_score INTEGER CHECK (nps_score >= 0 AND nps_score <= 10), -- Net Promoter Score (0-10)
  
  -- Respondent info
  respondent_email TEXT,
  respondent_name TEXT,
  respondent_id VARCHAR(255) REFERENCES users(user_id) ON DELETE SET NULL,
  
  -- Survey metadata
  survey_sent_at TIMESTAMPTZ,
  survey_responded_at TIMESTAMPTZ DEFAULT NOW(),
  survey_channel TEXT DEFAULT 'email', -- email, in-app, sms
  
  -- Sentiment analysis (calculated)
  sentiment_score DECIMAL(3, 2), -- -1.0 to 1.0 (negative to positive)
  sentiment_label TEXT, -- positive, neutral, negative
  
  -- Status
  is_processed BOOLEAN DEFAULT false,
  processed_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: csat_analytics
-- Aggregated CSAT metrics for reporting
CREATE TABLE IF NOT EXISTS csat_analytics (
  id BIGSERIAL PRIMARY KEY,
  
  -- Time period
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  period_type TEXT NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly')),
  
  -- Metrics
  total_surveys INTEGER DEFAULT 0,
  total_responses INTEGER DEFAULT 0,
  response_rate DECIMAL(5, 2) DEFAULT 0, -- Percentage
  
  -- Rating metrics
  average_rating DECIMAL(3, 2) DEFAULT 0,
  rating_distribution JSONB DEFAULT '{"1": 0, "2": 0, "3": 0, "4": 0, "5": 0}'::jsonb,
  
  -- NPS metrics
  average_nps DECIMAL(4, 2) DEFAULT 0,
  promoters_count INTEGER DEFAULT 0, -- NPS 9-10
  passives_count INTEGER DEFAULT 0, -- NPS 7-8
  detractors_count INTEGER DEFAULT 0, -- NPS 0-6
  nps_score DECIMAL(5, 2) DEFAULT 0, -- (Promoters - Detractors) / Total * 100
  
  -- Sentiment metrics
  positive_sentiment_count INTEGER DEFAULT 0,
  neutral_sentiment_count INTEGER DEFAULT 0,
  negative_sentiment_count INTEGER DEFAULT 0,
  average_sentiment_score DECIMAL(3, 2) DEFAULT 0,
  
  -- Team/Group breakdown (optional)
  team_id SMALLINT REFERENCES groups(group_id) ON DELETE SET NULL,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(period_start, period_end, period_type, team_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_csat_surveys_ticket ON csat_surveys(ticket_id, ticket_type);
CREATE INDEX IF NOT EXISTS idx_csat_surveys_respondent ON csat_surveys(respondent_email);
CREATE INDEX IF NOT EXISTS idx_csat_surveys_rating ON csat_surveys(rating);
CREATE INDEX IF NOT EXISTS idx_csat_surveys_sentiment ON csat_surveys(sentiment_label);
CREATE INDEX IF NOT EXISTS idx_csat_surveys_responded_at ON csat_surveys(survey_responded_at DESC);
CREATE INDEX IF NOT EXISTS idx_csat_analytics_period ON csat_analytics(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_csat_analytics_team ON csat_analytics(team_id);

-- Function to update updated_at timestamp
-- Drop triggers if they exist (for idempotent migrations)
DROP TRIGGER IF EXISTS update_csat_surveys_updated_at ON csat_surveys;
DROP TRIGGER IF EXISTS update_csat_analytics_updated_at ON csat_analytics;

-- Create triggers
CREATE TRIGGER update_csat_surveys_updated_at BEFORE UPDATE ON csat_surveys
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_csat_analytics_updated_at BEFORE UPDATE ON csat_analytics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate NPS score
CREATE OR REPLACE FUNCTION calculate_nps(promoters INTEGER, passives INTEGER, detractors INTEGER)
RETURNS DECIMAL(5, 2) AS $$
DECLARE
  total INTEGER;
  nps DECIMAL(5, 2);
BEGIN
  total := promoters + passives + detractors;
  IF total = 0 THEN
    RETURN 0;
  END IF;
  nps := ((promoters::DECIMAL - detractors::DECIMAL) / total::DECIMAL) * 100;
  RETURN nps;
END;
$$ LANGUAGE plpgsql;

