-- Drop the trigger and function that won't work with encrypted data
DROP TRIGGER IF EXISTS trigger_cleanup_old_workout_logs ON workout_logs;
DROP FUNCTION IF EXISTS public.cleanup_old_workout_logs();