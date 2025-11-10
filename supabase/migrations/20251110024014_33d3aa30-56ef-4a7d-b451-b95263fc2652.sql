-- Add proper foreign key constraints to workout tables
ALTER TABLE workout_sessions
ADD CONSTRAINT fk_workout_sessions_batch
FOREIGN KEY (batch_id) REFERENCES workout_batches(id) ON DELETE CASCADE;

ALTER TABLE workout_exercises
ADD CONSTRAINT fk_workout_exercises_batch
FOREIGN KEY (batch_id) REFERENCES workout_batches(id) ON DELETE CASCADE;

-- Remove formula_weights column from predictions (only store weighted average)
ALTER TABLE workout_predictions
DROP COLUMN IF EXISTS encrypted_formula_weights;

-- Create function to enforce max 4 exercises per name per batch
CREATE OR REPLACE FUNCTION check_exercise_limit()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql;

-- Add trigger to enforce exercise limit
DROP TRIGGER IF EXISTS enforce_exercise_limit ON workout_exercises;
CREATE TRIGGER enforce_exercise_limit
BEFORE INSERT ON workout_exercises
FOR EACH ROW
EXECUTE FUNCTION check_exercise_limit();

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_workout_sessions_batch_id ON workout_sessions(batch_id);
CREATE INDEX IF NOT EXISTS idx_workout_exercises_batch_id ON workout_exercises(batch_id);
CREATE INDEX IF NOT EXISTS idx_workout_exercises_name ON workout_exercises(name, batch_id);