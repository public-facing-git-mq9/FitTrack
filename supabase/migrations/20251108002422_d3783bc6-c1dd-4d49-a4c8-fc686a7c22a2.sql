-- Drop existing RLS policies that reference user_id
DROP POLICY IF EXISTS "Users can view their own sessions" ON public.workout_sessions;
DROP POLICY IF EXISTS "Users can create their own sessions" ON public.workout_sessions;
DROP POLICY IF EXISTS "Users can update their own sessions" ON public.workout_sessions;
DROP POLICY IF EXISTS "Users can delete their own sessions" ON public.workout_sessions;

DROP POLICY IF EXISTS "Users can view their own exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Users can create their own exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Users can update their own exercises" ON public.workout_exercises;
DROP POLICY IF EXISTS "Users can delete their own exercises" ON public.workout_exercises;

DROP POLICY IF EXISTS "Users can view their own workout logs" ON public.workout_logs;
DROP POLICY IF EXISTS "Users can create their own workout logs" ON public.workout_logs;
DROP POLICY IF EXISTS "Users can update their own workout logs" ON public.workout_logs;
DROP POLICY IF EXISTS "Users can delete their own workout logs" ON public.workout_logs;

DROP POLICY IF EXISTS "Users can view their own predictions" ON public.workout_predictions;
DROP POLICY IF EXISTS "Users can create predictions for their sessions" ON public.workout_predictions;
DROP POLICY IF EXISTS "Users can update their predictions" ON public.workout_predictions;
DROP POLICY IF EXISTS "Users can delete their predictions" ON public.workout_predictions;

-- Create workout_batches table
CREATE TABLE IF NOT EXISTS public.workout_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  encrypted_user_validator TEXT NOT NULL,
  is_current BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  merged_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.workout_batches ENABLE ROW LEVEL SECURITY;

-- Batch policies: authenticated users can work with batches
CREATE POLICY "Authenticated users can create batches"
  ON public.workout_batches FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view batches"
  ON public.workout_batches FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can update batches"
  ON public.workout_batches FOR UPDATE
  TO authenticated
  USING (true);

-- Drop user_id columns and add batch_id
ALTER TABLE public.workout_sessions DROP COLUMN IF EXISTS user_id;
ALTER TABLE public.workout_sessions ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.workout_batches(id) ON DELETE CASCADE;

ALTER TABLE public.workout_exercises DROP COLUMN IF EXISTS user_id;
ALTER TABLE public.workout_exercises ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.workout_batches(id) ON DELETE CASCADE;

-- Create new RLS policies requiring authentication
CREATE POLICY "Authenticated users can view sessions"
  ON public.workout_sessions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create sessions"
  ON public.workout_sessions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update sessions"
  ON public.workout_sessions FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can delete sessions"
  ON public.workout_sessions FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can view exercises"
  ON public.workout_exercises FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create exercises"
  ON public.workout_exercises FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update exercises"
  ON public.workout_exercises FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can delete exercises"
  ON public.workout_exercises FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can view workout logs"
  ON public.workout_logs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create workout logs"
  ON public.workout_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update workout logs"
  ON public.workout_logs FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can delete workout logs"
  ON public.workout_logs FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can view predictions"
  ON public.workout_predictions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create predictions"
  ON public.workout_predictions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update predictions"
  ON public.workout_predictions FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can delete predictions"
  ON public.workout_predictions FOR DELETE
  TO authenticated
  USING (true);