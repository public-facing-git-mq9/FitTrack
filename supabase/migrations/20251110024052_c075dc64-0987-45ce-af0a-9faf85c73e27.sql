-- Fix search_path for check_exercise_limit function
CREATE OR REPLACE FUNCTION check_exercise_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (
    SELECT COUNT(*) 
    FROM workout_exercises 
    WHERE batch_id = NEW.batch_id 
    AND name = NEW.name
  ) >= 4 THEN
    RAISE EXCEPTION 'Maximum 4 exercises with the same name per batch';
  END IF;
  RETURN NEW;
END;
$$;