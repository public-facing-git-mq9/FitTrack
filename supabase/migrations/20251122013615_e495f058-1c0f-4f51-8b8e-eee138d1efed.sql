-- Fix get_or_create_user_salt to use built-in md5 instead of pgcrypto digest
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
  -- Using built-in md5 function (no pgcrypto extension needed)
  IF v_salt IS NULL THEN
    v_salt := encode(
      decode(md5(p_user_id::text || 'fittrack_encryption_salt_2024_v1'), 'hex'),
      'base64'
    );
  END IF;
  
  RETURN v_salt;
END;
$function$;