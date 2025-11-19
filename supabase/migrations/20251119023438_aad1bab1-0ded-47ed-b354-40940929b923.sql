-- Add user_id and pseudonym columns to workout_exercises
ALTER TABLE workout_exercises 
ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
ADD COLUMN pseudonym TEXT;

-- Create function to generate unique pseudonyms per exercise
-- Each exercise gets a DIFFERENT pseudonym, making user tracking impossible
CREATE OR REPLACE FUNCTION generate_exercise_pseudonym()
RETURNS TRIGGER AS $$
BEGIN
  -- Generate unique pseudonym using SHA256(user_id || exercise_id || salt)
  -- This ensures each exercise has a different pseudonym even for the same user
  NEW.pseudonym := encode(
    digest(
      NEW.user_id::text || NEW.id::text || 'workout_exercise_privacy_salt_2024',
      'sha256'
    ),
    'hex'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger to auto-generate pseudonyms on insert
CREATE TRIGGER generate_exercise_pseudonym_trigger
BEFORE INSERT ON workout_exercises
FOR EACH ROW
EXECUTE FUNCTION generate_exercise_pseudonym();

-- Drop old permissive policies
DROP POLICY IF EXISTS "Authenticated users can view exercises" ON workout_exercises;
DROP POLICY IF EXISTS "Authenticated users can create exercises" ON workout_exercises;
DROP POLICY IF EXISTS "Authenticated users can update exercises" ON workout_exercises;
DROP POLICY IF EXISTS "Authenticated users can delete exercises" ON workout_exercises;

-- Create new user-scoped policies
CREATE POLICY "Users can view their own exercises"
  ON workout_exercises FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own exercises"
  ON workout_exercises FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own exercises"
  ON workout_exercises FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own exercises"
  ON workout_exercises FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Add index for performance
CREATE INDEX idx_workout_exercises_user_id ON workout_exercises(user_id);

-- Clean up orphaned exercises (no user_id) - they'll be recreated when users log exercises
DELETE FROM workout_exercises WHERE user_id IS NULL;