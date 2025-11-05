-- Remove created_at columns from personal workout data tables for privacy
ALTER TABLE public.workout_sessions DROP COLUMN IF EXISTS created_at;
ALTER TABLE public.workout_logs DROP COLUMN IF EXISTS created_at;
ALTER TABLE public.workout_exercises DROP COLUMN IF EXISTS created_at;
ALTER TABLE public.workout_predictions DROP COLUMN IF EXISTS created_at;