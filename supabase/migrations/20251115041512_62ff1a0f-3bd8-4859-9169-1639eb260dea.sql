-- Add encryption_salt to workout_batches for zero-knowledge encryption
-- Each user will have a unique salt for PBKDF2 key derivation
ALTER TABLE public.workout_batches 
ADD COLUMN encryption_salt TEXT;

-- Add index for faster lookups by user_id
CREATE INDEX IF NOT EXISTS idx_workout_batches_user_id ON public.workout_batches(user_id);

-- Create a function to get or create the encryption salt for a user
CREATE OR REPLACE FUNCTION public.get_or_create_user_salt(p_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_salt TEXT;
  v_batch_id UUID;
BEGIN
  -- Try to get existing salt from any batch
  SELECT encryption_salt INTO v_salt
  FROM workout_batches
  WHERE user_id = p_user_id
    AND encryption_salt IS NOT NULL
  LIMIT 1;
  
  -- If no salt exists, this will be set on first batch creation
  RETURN v_salt;
END;
$$;

-- Comment explaining the zero-knowledge architecture
COMMENT ON COLUMN public.workout_batches.encryption_salt IS 'Per-user salt for PBKDF2 key derivation. Used for zero-knowledge encryption where keys are derived from password and never stored.';
