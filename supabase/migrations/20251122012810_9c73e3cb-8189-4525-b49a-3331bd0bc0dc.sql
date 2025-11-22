-- Enable pgcrypto extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Fix get_or_create_user_salt to properly use digest with explicit casting
CREATE OR REPLACE FUNCTION public.get_or_create_user_salt(p_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_salt TEXT;
BEGIN
  -- Try to get existing salt from any batch
  SELECT encryption_salt INTO v_salt
  FROM workout_batches
  WHERE user_id = p_user_id
    AND encryption_salt IS NOT NULL
  LIMIT 1;
  
  -- If no salt exists, generate a deterministic one based on user_id
  -- This ensures the same user always gets the same salt
  IF v_salt IS NULL THEN
    -- Generate deterministic salt using SHA-256 of user_id + server secret
    -- Explicit cast to text to avoid "unknown" type errors
    v_salt := encode(
      digest(
        (p_user_id::text || 'fittrack_encryption_salt_2024_v1')::bytea,
        'sha256'::text
      ),
      'base64'
    );
  END IF;
  
  RETURN v_salt;
END;
$function$;