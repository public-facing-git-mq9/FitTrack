
-- Migration: 20251102011455

-- Migration: 20251101014547
-- Create form_submissions table
CREATE TABLE public.form_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_id UUID NOT NULL,
  session_token UUID NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  device_info JSONB NOT NULL,
  browser_info JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create form_interactions table for fraud detection
CREATE TABLE public.form_interactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_id UUID NOT NULL,
  session_token UUID NOT NULL,
  input_name TEXT NOT NULL,
  input_value TEXT,
  interaction_type TEXT NOT NULL,
  device_info JSONB NOT NULL,
  browser_info JSONB NOT NULL,
  interaction_timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create section_timings table
CREATE TABLE public.section_timings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_id UUID NOT NULL,
  session_token UUID NOT NULL,
  section_name TEXT NOT NULL,
  time_spent_seconds NUMERIC NOT NULL,
  device_info JSONB NOT NULL,
  browser_info JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.form_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.section_timings ENABLE ROW LEVEL SECURITY;

-- Create policies to allow anonymous inserts (public forms)
CREATE POLICY "Allow anonymous inserts" 
ON public.form_submissions 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow anonymous interaction inserts" 
ON public.form_interactions 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow anonymous timing inserts" 
ON public.section_timings 
FOR INSERT 
WITH CHECK (true);

-- Create indexes for better query performance
CREATE INDEX idx_form_submissions_anonymous_id ON public.form_submissions(anonymous_id);
CREATE INDEX idx_form_submissions_session_token ON public.form_submissions(session_token);
CREATE INDEX idx_form_interactions_anonymous_id ON public.form_interactions(anonymous_id);
CREATE INDEX idx_form_interactions_session_token ON public.form_interactions(session_token);
CREATE INDEX idx_section_timings_anonymous_id ON public.section_timings(anonymous_id);
CREATE INDEX idx_section_timings_session_token ON public.section_timings(session_token);

-- Migration: 20251102010804
-- Update section_timings table to remove device_info and browser_info columns
ALTER TABLE public.section_timings 
DROP COLUMN device_info,
DROP COLUMN browser_info;


-- Migration: 20251102013731
-- Update form_submissions table to match new form fields
ALTER TABLE form_submissions 
  DROP COLUMN IF EXISTS name,
  DROP COLUMN IF EXISTS email,
  DROP COLUMN IF EXISTS message;

ALTER TABLE form_submissions 
  ADD COLUMN IF NOT EXISTS first_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ambitions TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS support_type TEXT NOT NULL DEFAULT 'other',
  ADD COLUMN IF NOT EXISTS run_for_president TEXT NOT NULL DEFAULT 'no',
  ADD COLUMN IF NOT EXISTS share_contact TEXT,
  ADD COLUMN IF NOT EXISTS funny_link TEXT,
  ADD COLUMN IF NOT EXISTS link_description TEXT,
  ADD COLUMN IF NOT EXISTS presidential_slogan TEXT,
  ADD COLUMN IF NOT EXISTS make_tshirts TEXT NOT NULL DEFAULT 'maybe';

-- Migration: 20251103030611
-- Update form_submissions table to match new form structure
ALTER TABLE public.form_submissions 
  -- Change share_contact from text to boolean
  DROP COLUMN IF EXISTS share_contact,
  ADD COLUMN share_contact boolean DEFAULT false;

-- Add new presidential_phrase column (separate from presidential_slogan)
ALTER TABLE public.form_submissions
  ADD COLUMN IF NOT EXISTS presidential_phrase text;

-- Update comments for clarity
COMMENT ON COLUMN public.form_submissions.share_contact IS 'Whether user wants to share contact info in the future (yes/no)';
COMMENT ON COLUMN public.form_submissions.presidential_slogan IS 'Presidential campaign slogan';
COMMENT ON COLUMN public.form_submissions.presidential_phrase IS 'A unique phrase personal to the user';

-- Migration: 20251104025359
-- Create share_tracking table
CREATE TABLE public.share_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shared_by_session_token UUID NOT NULL,
  share_method TEXT NOT NULL CHECK (share_method IN ('messages', 'instagram', 'snapchat', 'email')),
  referred_session_token UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.share_tracking ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts for share tracking
CREATE POLICY "Allow anonymous share tracking inserts"
ON public.share_tracking
FOR INSERT
WITH CHECK (true);

-- Migration: 20251104033457
-- Add latitude and longitude columns to form_submissions
ALTER TABLE public.form_submissions
ADD COLUMN latitude numeric,
ADD COLUMN longitude numeric;

-- Add latitude and longitude columns to form_interactions
ALTER TABLE public.form_interactions
ADD COLUMN latitude numeric,
ADD COLUMN longitude numeric;

-- Migration: 20251105025645
-- Add field_category and build_next columns to form_interactions and form_submissions tables

-- Add field_category to form_interactions to track input type
ALTER TABLE public.form_interactions 
ADD COLUMN field_category text;

-- Add build_next field to form_submissions to capture user's next project ideas
ALTER TABLE public.form_submissions 
ADD COLUMN build_next text;

-- Migration: 20251105152625
-- Create form completion tracking table
CREATE TABLE public.form_completion_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_id UUID NOT NULL,
  session_token UUID NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_seconds NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.form_completion_tracking ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts and updates
CREATE POLICY "Allow anonymous form completion tracking inserts"
ON public.form_completion_tracking
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Allow anonymous form completion tracking updates"
ON public.form_completion_tracking
FOR UPDATE
USING (true);

-- Create index for performance
CREATE INDEX idx_form_completion_session ON form_completion_tracking(session_token);

-- Create statistics table
CREATE TABLE public.statistics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_name TEXT NOT NULL,
  metric_type TEXT NOT NULL,
  category TEXT,
  mean_value NUMERIC,
  standard_deviation NUMERIC,
  sample_size INTEGER,
  confidence_interval_lower NUMERIC,
  confidence_interval_upper NUMERIC,
  outliers_removed INTEGER DEFAULT 0,
  test_statistic NUMERIC,
  p_value NUMERIC,
  last_calculated TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.statistics ENABLE ROW LEVEL SECURITY;

-- Allow reads for statistics
CREATE POLICY "Allow anonymous statistics reads"
ON public.statistics
FOR SELECT
USING (true);

-- Create unique constraint
CREATE UNIQUE INDEX statistics_unique_metric 
ON statistics(metric_name, metric_type, COALESCE(category, ''));

-- Function to calculate statistics with 3-sigma outlier removal
CREATE OR REPLACE FUNCTION calculate_statistics_with_outlier_removal()
RETURNS void AS $$
DECLARE
  stat_record RECORD;
BEGIN
  -- Calculate session duration statistics (sum of all section timings per session)
  WITH session_durations AS (
    SELECT 
      session_token,
      SUM(time_spent_seconds) as total_duration
    FROM section_timings
    GROUP BY session_token
  ),
  initial_stats AS (
    SELECT 
      AVG(total_duration) as mean_val,
      STDDEV_POP(total_duration) as std_val,
      COUNT(*) as sample_count
    FROM session_durations
  ),
  filtered_sessions AS (
    SELECT sd.total_duration
    FROM session_durations sd
    CROSS JOIN initial_stats s
    WHERE s.std_val IS NOT NULL 
      AND sd.total_duration BETWEEN 
        (s.mean_val - 3 * s.std_val) AND 
        (s.mean_val + 3 * s.std_val)
  ),
  final_stats AS (
    SELECT 
      AVG(total_duration) as final_mean,
      STDDEV_POP(total_duration) as final_std,
      COUNT(*) as final_count
    FROM filtered_sessions
  )
  INSERT INTO statistics (
    metric_name,
    metric_type,
    mean_value,
    standard_deviation,
    sample_size,
    outliers_removed,
    confidence_interval_lower,
    confidence_interval_upper
  )
  SELECT 
    'session_duration_seconds',
    'session_duration',
    final_mean,
    final_std,
    final_count,
    (SELECT sample_count FROM initial_stats) - final_count,
    final_mean - (1.96 * final_std / SQRT(NULLIF(final_count, 0))),
    final_mean + (1.96 * final_std / SQRT(NULLIF(final_count, 0)))
  FROM final_stats
  WHERE final_mean IS NOT NULL
  ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
  DO UPDATE SET
    mean_value = EXCLUDED.mean_value,
    standard_deviation = EXCLUDED.standard_deviation,
    sample_size = EXCLUDED.sample_size,
    outliers_removed = EXCLUDED.outliers_removed,
    confidence_interval_lower = EXCLUDED.confidence_interval_lower,
    confidence_interval_upper = EXCLUDED.confidence_interval_upper,
    last_calculated = now();

  -- Calculate section timing statistics by section name
  FOR stat_record IN 
    SELECT DISTINCT section_name FROM section_timings
  LOOP
    WITH section_data AS (
      SELECT time_spent_seconds
      FROM section_timings
      WHERE section_name = stat_record.section_name
    ),
    initial_stats AS (
      SELECT 
        AVG(time_spent_seconds) as mean_val,
        STDDEV_POP(time_spent_seconds) as std_val,
        COUNT(*) as sample_count
      FROM section_data
    ),
    filtered_data AS (
      SELECT sd.time_spent_seconds
      FROM section_data sd
      CROSS JOIN initial_stats s
      WHERE s.std_val IS NOT NULL
        AND sd.time_spent_seconds BETWEEN 
          (s.mean_val - 3 * s.std_val) AND 
          (s.mean_val + 3 * s.std_val)
    ),
    final_stats AS (
      SELECT 
        AVG(time_spent_seconds) as final_mean,
        STDDEV_POP(time_spent_seconds) as final_std,
        COUNT(*) as final_count
      FROM filtered_data
    )
    INSERT INTO statistics (
      metric_name,
      metric_type,
      category,
      mean_value,
      standard_deviation,
      sample_size,
      outliers_removed,
      confidence_interval_lower,
      confidence_interval_upper
    )
    SELECT 
      'section_time_seconds',
      'section_timing',
      stat_record.section_name,
      final_mean,
      final_std,
      final_count,
      (SELECT sample_count FROM initial_stats) - final_count,
      final_mean - (1.96 * final_std / SQRT(NULLIF(final_count, 0))),
      final_mean + (1.96 * final_std / SQRT(NULLIF(final_count, 0)))
    FROM final_stats
    WHERE final_mean IS NOT NULL
    ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
    DO UPDATE SET
      mean_value = EXCLUDED.mean_value,
      standard_deviation = EXCLUDED.standard_deviation,
      sample_size = EXCLUDED.sample_size,
      outliers_removed = EXCLUDED.outliers_removed,
      confidence_interval_lower = EXCLUDED.confidence_interval_lower,
      confidence_interval_upper = EXCLUDED.confidence_interval_upper,
      last_calculated = now();
  END LOOP;

  -- Calculate form completion statistics
  WITH completion_data AS (
    SELECT duration_seconds
    FROM form_completion_tracking
    WHERE duration_seconds IS NOT NULL
  ),
  initial_stats AS (
    SELECT 
      AVG(duration_seconds) as mean_val,
      STDDEV_POP(duration_seconds) as std_val,
      COUNT(*) as sample_count
    FROM completion_data
  ),
  filtered_data AS (
    SELECT cd.duration_seconds
    FROM completion_data cd
    CROSS JOIN initial_stats s
    WHERE s.std_val IS NOT NULL
      AND cd.duration_seconds BETWEEN 
        (s.mean_val - 3 * s.std_val) AND 
        (s.mean_val + 3 * s.std_val)
  ),
  final_stats AS (
    SELECT 
      AVG(duration_seconds) as final_mean,
      STDDEV_POP(duration_seconds) as final_std,
      COUNT(*) as final_count
    FROM filtered_data
  )
  INSERT INTO statistics (
    metric_name,
    metric_type,
    mean_value,
    standard_deviation,
    sample_size,
    outliers_removed,
    confidence_interval_lower,
    confidence_interval_upper
  )
  SELECT 
    'form_completion_seconds',
    'form_completion',
    final_mean,
    final_std,
    final_count,
    (SELECT sample_count FROM initial_stats) - final_count,
    final_mean - (1.96 * final_std / SQRT(NULLIF(final_count, 0))),
    final_mean + (1.96 * final_std / SQRT(NULLIF(final_count, 0)))
  FROM final_stats
  WHERE final_mean IS NOT NULL
  ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
  DO UPDATE SET
    mean_value = EXCLUDED.mean_value,
    standard_deviation = EXCLUDED.standard_deviation,
    sample_size = EXCLUDED.sample_size,
    outliers_removed = EXCLUDED.outliers_removed,
    confidence_interval_lower = EXCLUDED.confidence_interval_lower,
    confidence_interval_upper = EXCLUDED.confidence_interval_upper,
    last_calculated = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Migration: 20251105152710
-- Fix search_path for calculate_statistics_with_outlier_removal function
CREATE OR REPLACE FUNCTION calculate_statistics_with_outlier_removal()
RETURNS void 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stat_record RECORD;
BEGIN
  -- Calculate session duration statistics (sum of all section timings per session)
  WITH session_durations AS (
    SELECT 
      session_token,
      SUM(time_spent_seconds) as total_duration
    FROM section_timings
    GROUP BY session_token
  ),
  initial_stats AS (
    SELECT 
      AVG(total_duration) as mean_val,
      STDDEV_POP(total_duration) as std_val,
      COUNT(*) as sample_count
    FROM session_durations
  ),
  filtered_sessions AS (
    SELECT sd.total_duration
    FROM session_durations sd
    CROSS JOIN initial_stats s
    WHERE s.std_val IS NOT NULL 
      AND sd.total_duration BETWEEN 
        (s.mean_val - 3 * s.std_val) AND 
        (s.mean_val + 3 * s.std_val)
  ),
  final_stats AS (
    SELECT 
      AVG(total_duration) as final_mean,
      STDDEV_POP(total_duration) as final_std,
      COUNT(*) as final_count
    FROM filtered_sessions
  )
  INSERT INTO statistics (
    metric_name,
    metric_type,
    mean_value,
    standard_deviation,
    sample_size,
    outliers_removed,
    confidence_interval_lower,
    confidence_interval_upper
  )
  SELECT 
    'session_duration_seconds',
    'session_duration',
    final_mean,
    final_std,
    final_count,
    (SELECT sample_count FROM initial_stats) - final_count,
    final_mean - (1.96 * final_std / SQRT(NULLIF(final_count, 0))),
    final_mean + (1.96 * final_std / SQRT(NULLIF(final_count, 0)))
  FROM final_stats
  WHERE final_mean IS NOT NULL
  ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
  DO UPDATE SET
    mean_value = EXCLUDED.mean_value,
    standard_deviation = EXCLUDED.standard_deviation,
    sample_size = EXCLUDED.sample_size,
    outliers_removed = EXCLUDED.outliers_removed,
    confidence_interval_lower = EXCLUDED.confidence_interval_lower,
    confidence_interval_upper = EXCLUDED.confidence_interval_upper,
    last_calculated = now();

  -- Calculate section timing statistics by section name
  FOR stat_record IN 
    SELECT DISTINCT section_name FROM section_timings
  LOOP
    WITH section_data AS (
      SELECT time_spent_seconds
      FROM section_timings
      WHERE section_name = stat_record.section_name
    ),
    initial_stats AS (
      SELECT 
        AVG(time_spent_seconds) as mean_val,
        STDDEV_POP(time_spent_seconds) as std_val,
        COUNT(*) as sample_count
      FROM section_data
    ),
    filtered_data AS (
      SELECT sd.time_spent_seconds
      FROM section_data sd
      CROSS JOIN initial_stats s
      WHERE s.std_val IS NOT NULL
        AND sd.time_spent_seconds BETWEEN 
          (s.mean_val - 3 * s.std_val) AND 
          (s.mean_val + 3 * s.std_val)
    ),
    final_stats AS (
      SELECT 
        AVG(time_spent_seconds) as final_mean,
        STDDEV_POP(time_spent_seconds) as final_std,
        COUNT(*) as final_count
      FROM filtered_data
    )
    INSERT INTO statistics (
      metric_name,
      metric_type,
      category,
      mean_value,
      standard_deviation,
      sample_size,
      outliers_removed,
      confidence_interval_lower,
      confidence_interval_upper
    )
    SELECT 
      'section_time_seconds',
      'section_timing',
      stat_record.section_name,
      final_mean,
      final_std,
      final_count,
      (SELECT sample_count FROM initial_stats) - final_count,
      final_mean - (1.96 * final_std / SQRT(NULLIF(final_count, 0))),
      final_mean + (1.96 * final_std / SQRT(NULLIF(final_count, 0)))
    FROM final_stats
    WHERE final_mean IS NOT NULL
    ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
    DO UPDATE SET
      mean_value = EXCLUDED.mean_value,
      standard_deviation = EXCLUDED.standard_deviation,
      sample_size = EXCLUDED.sample_size,
      outliers_removed = EXCLUDED.outliers_removed,
      confidence_interval_lower = EXCLUDED.confidence_interval_lower,
      confidence_interval_upper = EXCLUDED.confidence_interval_upper,
      last_calculated = now();
  END LOOP;

  -- Calculate form completion statistics
  WITH completion_data AS (
    SELECT duration_seconds
    FROM form_completion_tracking
    WHERE duration_seconds IS NOT NULL
  ),
  initial_stats AS (
    SELECT 
      AVG(duration_seconds) as mean_val,
      STDDEV_POP(duration_seconds) as std_val,
      COUNT(*) as sample_count
    FROM completion_data
  ),
  filtered_data AS (
    SELECT cd.duration_seconds
    FROM completion_data cd
    CROSS JOIN initial_stats s
    WHERE s.std_val IS NOT NULL
      AND cd.duration_seconds BETWEEN 
        (s.mean_val - 3 * s.std_val) AND 
        (s.mean_val + 3 * s.std_val)
  ),
  final_stats AS (
    SELECT 
      AVG(duration_seconds) as final_mean,
      STDDEV_POP(duration_seconds) as final_std,
      COUNT(*) as final_count
    FROM filtered_data
  )
  INSERT INTO statistics (
    metric_name,
    metric_type,
    mean_value,
    standard_deviation,
    sample_size,
    outliers_removed,
    confidence_interval_lower,
    confidence_interval_upper
  )
  SELECT 
    'form_completion_seconds',
    'form_completion',
    final_mean,
    final_std,
    final_count,
    (SELECT sample_count FROM initial_stats) - final_count,
    final_mean - (1.96 * final_std / SQRT(NULLIF(final_count, 0))),
    final_mean + (1.96 * final_std / SQRT(NULLIF(final_count, 0)))
  FROM final_stats
  WHERE final_mean IS NOT NULL
  ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
  DO UPDATE SET
    mean_value = EXCLUDED.mean_value,
    standard_deviation = EXCLUDED.standard_deviation,
    sample_size = EXCLUDED.sample_size,
    outliers_removed = EXCLUDED.outliers_removed,
    confidence_interval_lower = EXCLUDED.confidence_interval_lower,
    confidence_interval_upper = EXCLUDED.confidence_interval_upper,
    last_calculated = now();
END;
$$;

-- Migration: 20251105153209
-- Create share click tracking table
CREATE TABLE public.share_click_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_id UUID NOT NULL,
  session_token UUID NOT NULL,
  share_method TEXT NOT NULL,
  clicked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.share_click_tracking ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts
CREATE POLICY "Allow anonymous share click tracking inserts"
ON public.share_click_tracking
FOR INSERT
WITH CHECK (true);

-- Create index for performance
CREATE INDEX idx_share_click_method ON share_click_tracking(share_method);

-- Update statistics function to include share click analysis
CREATE OR REPLACE FUNCTION calculate_statistics_with_outlier_removal()
RETURNS void 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stat_record RECORD;
  total_share_clicks INTEGER;
BEGIN
  -- Calculate session duration statistics (sum of all section timings per session)
  WITH session_durations AS (
    SELECT 
      session_token,
      SUM(time_spent_seconds) as total_duration
    FROM section_timings
    GROUP BY session_token
  ),
  initial_stats AS (
    SELECT 
      AVG(total_duration) as mean_val,
      STDDEV_POP(total_duration) as std_val,
      COUNT(*) as sample_count
    FROM session_durations
  ),
  filtered_sessions AS (
    SELECT sd.total_duration
    FROM session_durations sd
    CROSS JOIN initial_stats s
    WHERE s.std_val IS NOT NULL 
      AND sd.total_duration BETWEEN 
        (s.mean_val - 3 * s.std_val) AND 
        (s.mean_val + 3 * s.std_val)
  ),
  final_stats AS (
    SELECT 
      AVG(total_duration) as final_mean,
      STDDEV_POP(total_duration) as final_std,
      COUNT(*) as final_count
    FROM filtered_sessions
  )
  INSERT INTO statistics (
    metric_name,
    metric_type,
    mean_value,
    standard_deviation,
    sample_size,
    outliers_removed,
    confidence_interval_lower,
    confidence_interval_upper
  )
  SELECT 
    'session_duration_seconds',
    'session_duration',
    final_mean,
    final_std,
    final_count,
    (SELECT sample_count FROM initial_stats) - final_count,
    final_mean - (1.96 * final_std / SQRT(NULLIF(final_count, 0))),
    final_mean + (1.96 * final_std / SQRT(NULLIF(final_count, 0)))
  FROM final_stats
  WHERE final_mean IS NOT NULL
  ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
  DO UPDATE SET
    mean_value = EXCLUDED.mean_value,
    standard_deviation = EXCLUDED.standard_deviation,
    sample_size = EXCLUDED.sample_size,
    outliers_removed = EXCLUDED.outliers_removed,
    confidence_interval_lower = EXCLUDED.confidence_interval_lower,
    confidence_interval_upper = EXCLUDED.confidence_interval_upper,
    last_calculated = now();

  -- Calculate section timing statistics by section name
  FOR stat_record IN 
    SELECT DISTINCT section_name FROM section_timings
  LOOP
    WITH section_data AS (
      SELECT time_spent_seconds
      FROM section_timings
      WHERE section_name = stat_record.section_name
    ),
    initial_stats AS (
      SELECT 
        AVG(time_spent_seconds) as mean_val,
        STDDEV_POP(time_spent_seconds) as std_val,
        COUNT(*) as sample_count
      FROM section_data
    ),
    filtered_data AS (
      SELECT sd.time_spent_seconds
      FROM section_data sd
      CROSS JOIN initial_stats s
      WHERE s.std_val IS NOT NULL
        AND sd.time_spent_seconds BETWEEN 
          (s.mean_val - 3 * s.std_val) AND 
          (s.mean_val + 3 * s.std_val)
    ),
    final_stats AS (
      SELECT 
        AVG(time_spent_seconds) as final_mean,
        STDDEV_POP(time_spent_seconds) as final_std,
        COUNT(*) as final_count
      FROM filtered_data
    )
    INSERT INTO statistics (
      metric_name,
      metric_type,
      category,
      mean_value,
      standard_deviation,
      sample_size,
      outliers_removed,
      confidence_interval_lower,
      confidence_interval_upper
    )
    SELECT 
      'section_time_seconds',
      'section_timing',
      stat_record.section_name,
      final_mean,
      final_std,
      final_count,
      (SELECT sample_count FROM initial_stats) - final_count,
      final_mean - (1.96 * final_std / SQRT(NULLIF(final_count, 0))),
      final_mean + (1.96 * final_std / SQRT(NULLIF(final_count, 0)))
    FROM final_stats
    WHERE final_mean IS NOT NULL
    ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
    DO UPDATE SET
      mean_value = EXCLUDED.mean_value,
      standard_deviation = EXCLUDED.standard_deviation,
      sample_size = EXCLUDED.sample_size,
      outliers_removed = EXCLUDED.outliers_removed,
      confidence_interval_lower = EXCLUDED.confidence_interval_lower,
      confidence_interval_upper = EXCLUDED.confidence_interval_upper,
      last_calculated = now();
  END LOOP;

  -- Calculate form completion statistics
  WITH completion_data AS (
    SELECT duration_seconds
    FROM form_completion_tracking
    WHERE duration_seconds IS NOT NULL
  ),
  initial_stats AS (
    SELECT 
      AVG(duration_seconds) as mean_val,
      STDDEV_POP(duration_seconds) as std_val,
      COUNT(*) as sample_count
    FROM completion_data
  ),
  filtered_data AS (
    SELECT cd.duration_seconds
    FROM completion_data cd
    CROSS JOIN initial_stats s
    WHERE s.std_val IS NOT NULL
      AND cd.duration_seconds BETWEEN 
        (s.mean_val - 3 * s.std_val) AND 
        (s.mean_val + 3 * s.std_val)
  ),
  final_stats AS (
    SELECT 
      AVG(duration_seconds) as final_mean,
      STDDEV_POP(duration_seconds) as final_std,
      COUNT(*) as final_count
    FROM filtered_data
  )
  INSERT INTO statistics (
    metric_name,
    metric_type,
    mean_value,
    standard_deviation,
    sample_size,
    outliers_removed,
    confidence_interval_lower,
    confidence_interval_upper
  )
  SELECT 
    'form_completion_seconds',
    'form_completion',
    final_mean,
    final_std,
    final_count,
    (SELECT sample_count FROM initial_stats) - final_count,
    final_mean - (1.96 * final_std / SQRT(NULLIF(final_count, 0))),
    final_mean + (1.96 * final_std / SQRT(NULLIF(final_count, 0)))
  FROM final_stats
  WHERE final_mean IS NOT NULL
  ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
  DO UPDATE SET
    mean_value = EXCLUDED.mean_value,
    standard_deviation = EXCLUDED.standard_deviation,
    sample_size = EXCLUDED.sample_size,
    outliers_removed = EXCLUDED.outliers_removed,
    confidence_interval_lower = EXCLUDED.confidence_interval_lower,
    confidence_interval_upper = EXCLUDED.confidence_interval_upper,
    last_calculated = now();

  -- Calculate share method probability statistics
  SELECT COUNT(*) INTO total_share_clicks FROM share_click_tracking;
  
  IF total_share_clicks > 0 THEN
    FOR stat_record IN 
      SELECT DISTINCT share_method FROM share_click_tracking
    LOOP
      WITH method_data AS (
        SELECT COUNT(*) as click_count
        FROM share_click_tracking
        WHERE share_method = stat_record.share_method
      )
      INSERT INTO statistics (
        metric_name,
        metric_type,
        category,
        mean_value,
        sample_size,
        metadata
      )
      SELECT 
        'share_click_probability',
        'share_method',
        stat_record.share_method,
        (click_count::numeric / total_share_clicks::numeric) * 100,
        click_count,
        jsonb_build_object(
          'total_clicks', total_share_clicks,
          'method_clicks', click_count,
          'probability_decimal', click_count::numeric / total_share_clicks::numeric
        )
      FROM method_data
      ON CONFLICT (metric_name, metric_type, COALESCE(category, ''))
      DO UPDATE SET
        mean_value = EXCLUDED.mean_value,
        sample_size = EXCLUDED.sample_size,
        metadata = EXCLUDED.metadata,
        last_calculated = now();
    END LOOP;
  END IF;
END;
$$;
