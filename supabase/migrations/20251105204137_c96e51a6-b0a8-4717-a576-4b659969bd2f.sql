-- Create auth tracking table
CREATE TABLE public.auth_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_token TEXT NOT NULL,
  attempt_type TEXT NOT NULL CHECK (attempt_type IN ('signin', 'signup')),
  email TEXT NOT NULL,
  user_agent TEXT,
  os_info TEXT,
  ip_address INET,
  latitude NUMERIC,
  longitude NUMERIC,
  fraud_score INTEGER DEFAULT 0,
  fraud_triggered BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster session lookups
CREATE INDEX idx_auth_attempts_session_token ON public.auth_attempts(session_token);
CREATE INDEX idx_auth_attempts_created_at ON public.auth_attempts(created_at);

-- Enable RLS
ALTER TABLE public.auth_attempts ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert (for tracking)
CREATE POLICY "Allow anonymous inserts for tracking" 
ON public.auth_attempts 
FOR INSERT 
WITH CHECK (true);

-- Create privacy policy content table
CREATE TABLE public.privacy_policy (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  version INTEGER NOT NULL DEFAULT 1,
  content TEXT NOT NULL,
  effective_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.privacy_policy ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read privacy policy
CREATE POLICY "Anyone can read privacy policy" 
ON public.privacy_policy 
FOR SELECT 
USING (true);

-- Insert initial privacy policy
INSERT INTO public.privacy_policy (content) VALUES (
  'Cookie Policy: We use session cookies to maintain your login state and prevent fraud. By signing in, you consent to our use of cookies for security purposes. We collect browser information, IP address, and geolocation data to detect suspicious activity and protect your account.'
);