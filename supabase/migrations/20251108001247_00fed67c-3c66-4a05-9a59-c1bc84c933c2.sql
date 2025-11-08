-- Create missing analytics and tracking tables
CREATE TABLE IF NOT EXISTS public.form_interactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_id TEXT NOT NULL,
  session_token TEXT NOT NULL,
  interaction_type TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.share_click_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_id TEXT NOT NULL,
  session_token TEXT NOT NULL,
  share_method TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.form_completion_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_id TEXT NOT NULL,
  session_token TEXT NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_seconds NUMERIC
);

CREATE TABLE IF NOT EXISTS public.section_timings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_id TEXT NOT NULL,
  session_token TEXT NOT NULL,
  section_name TEXT NOT NULL,
  time_spent_seconds NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.statistics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_name TEXT NOT NULL,
  metric_type TEXT NOT NULL,
  category TEXT DEFAULT '',
  mean_value NUMERIC,
  standard_deviation NUMERIC,
  sample_size INTEGER,
  outliers_removed INTEGER DEFAULT 0,
  confidence_interval_lower NUMERIC,
  confidence_interval_upper NUMERIC,
  metadata JSONB,
  last_calculated TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS statistics_metric_unique ON public.statistics(metric_name, metric_type, category);

CREATE TABLE IF NOT EXISTS public.privacy_policy (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  content TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  effective_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.deletion_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  processed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.form_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_click_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_completion_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.section_timings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_policy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deletion_requests ENABLE ROW LEVEL SECURITY;

-- Public policies for analytics
CREATE POLICY "Anyone can insert form interactions" ON public.form_interactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can insert share clicks" ON public.share_click_tracking FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can insert form completions" ON public.form_completion_tracking FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update form completions" ON public.form_completion_tracking FOR UPDATE USING (true);
CREATE POLICY "Anyone can insert section timings" ON public.section_timings FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view statistics" ON public.statistics FOR SELECT USING (true);
CREATE POLICY "Anyone can view privacy policy" ON public.privacy_policy FOR SELECT USING (true);
CREATE POLICY "Anyone can insert deletion requests" ON public.deletion_requests FOR INSERT WITH CHECK (true);