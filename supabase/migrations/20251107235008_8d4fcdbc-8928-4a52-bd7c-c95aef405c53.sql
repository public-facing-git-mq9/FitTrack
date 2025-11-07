-- Create auth_attempts table with fraud_occurrence array
CREATE TABLE IF NOT EXISTS auth_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  session_token text NOT NULL,
  ip_address text,
  user_agent text,
  operating_system text,
  fraud_triggered boolean DEFAULT false,
  fraud_score integer DEFAULT 0,
  fraud_occurrence jsonb[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Create device_sessions table to track rapid session creation
CREATE TABLE IF NOT EXISTS device_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL,
  session_token text NOT NULL,
  created_at timestamptz DEFAULT now(),
  ip_address text,
  user_agent text
);

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_auth_attempts_session_token ON auth_attempts(session_token);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_created_at ON auth_attempts(created_at);
CREATE INDEX IF NOT EXISTS idx_device_sessions_device_id ON device_sessions(device_id);
CREATE INDEX IF NOT EXISTS idx_device_sessions_created_at ON device_sessions(created_at);

-- Enable RLS
ALTER TABLE auth_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_sessions ENABLE ROW LEVEL SECURITY;

-- Policies for auth_attempts (service role only)
CREATE POLICY "Service role can insert auth attempts"
ON auth_attempts
FOR INSERT
TO service_role
WITH CHECK (true);

CREATE POLICY "Service role can view auth attempts"
ON auth_attempts
FOR SELECT
TO service_role
USING (true);

-- Policies for device_sessions (service role only)
CREATE POLICY "Service role can insert device sessions"
ON device_sessions
FOR INSERT
TO service_role
WITH CHECK (true);

CREATE POLICY "Service role can view device sessions"
ON device_sessions
FOR SELECT
TO service_role
USING (true);