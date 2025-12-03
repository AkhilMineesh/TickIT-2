-- Create verification_codes table for storing verification codes
-- This table persists codes across API requests in Next.js

CREATE TABLE IF NOT EXISTS verification_codes (
  id BIGSERIAL PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  code VARCHAR(10) NOT NULL,
  action VARCHAR(100) NOT NULL DEFAULT 'password_reset',
  method VARCHAR(20) NOT NULL DEFAULT 'email',
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Indexes for faster lookups
  CONSTRAINT verification_codes_user_action_key UNIQUE (user_id, action)
);

-- Index for faster expiration cleanup
CREATE INDEX IF NOT EXISTS idx_verification_codes_expires_at 
  ON verification_codes(expires_at);

-- Index for verified status
CREATE INDEX IF NOT EXISTS idx_verification_codes_verified 
  ON verification_codes(verified);

-- Clean up expired codes periodically (run this as a scheduled job)
-- DELETE FROM verification_codes WHERE expires_at < NOW() AND verified = FALSE;

