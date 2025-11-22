-- Fix get_or_create_user_salt to generate deterministic salt when none exists
-- This ensures every user always has a consistent encryption salt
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
    v_salt := encode(
      digest(
        p_user_id::text || 'fittrack_encryption_salt_2024_v1',
        'sha256'
      ),
      'base64'
    );
  END IF;
  
  RETURN v_salt;
END;
$function$;

-- Clean up corrupted data: Delete all batches with NULL encryption_salt
-- and their associated workout logs and predictions
DO $$
DECLARE
  v_corrupted_batch_ids UUID[];
BEGIN
  -- Get all batch IDs with NULL encryption salt
  SELECT ARRAY_AGG(id) INTO v_corrupted_batch_ids
  FROM workout_batches
  WHERE encryption_salt IS NULL;
  
  IF v_corrupted_batch_ids IS NOT NULL AND array_length(v_corrupted_batch_ids, 1) > 0 THEN
    -- Delete associated workout predictions
    DELETE FROM workout_predictions
    WHERE batch_id = ANY(v_corrupted_batch_ids);
    
    -- Delete associated workout logs
    DELETE FROM workout_logs
    WHERE batch_id = ANY(v_corrupted_batch_ids);
    
    -- Delete the corrupted batches
    DELETE FROM workout_batches
    WHERE id = ANY(v_corrupted_batch_ids);
    
    RAISE NOTICE 'Cleaned up % corrupted batches', array_length(v_corrupted_batch_ids, 1);
  END IF;
END $$;