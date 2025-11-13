-- Create table for user-specific encryption keys (encrypted server-side)
CREATE TABLE public.user_encryption_keys (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  encrypted_key text NOT NULL,
  key_version integer NOT NULL DEFAULT 1,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_encryption_keys ENABLE ROW LEVEL SECURITY;

-- Users can only access their own encryption key via edge function
CREATE POLICY "Service role can manage encryption keys"
ON public.user_encryption_keys
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Create function to auto-delete old workout logs when limit exceeded
CREATE OR REPLACE FUNCTION public.cleanup_old_workout_logs()
RETURNS TRIGGER AS $$
DECLARE
  log_count INTEGER;
  oldest_log_id uuid;
BEGIN
  -- Count logs with same exercise name and batch
  SELECT COUNT(*) INTO log_count
  FROM workout_logs
  WHERE batch_id = NEW.batch_id
  AND encrypted_exercise_name = NEW.encrypted_exercise_name;

  -- If we have 5 or more logs, delete the oldest one
  IF log_count >= 5 THEN
    SELECT id INTO oldest_log_id
    FROM workout_logs
    WHERE batch_id = NEW.batch_id
    AND encrypted_exercise_name = NEW.encrypted_exercise_name
    ORDER BY id ASC
    LIMIT 1;
    
    DELETE FROM workout_logs WHERE id = oldest_log_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to run cleanup after insert
CREATE TRIGGER trigger_cleanup_old_workout_logs
AFTER INSERT ON workout_logs
FOR EACH ROW
EXECUTE FUNCTION public.cleanup_old_workout_logs();