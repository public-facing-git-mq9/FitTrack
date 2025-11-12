-- Remove timestamps from workout_batches
ALTER TABLE workout_batches DROP COLUMN created_at;
ALTER TABLE workout_batches DROP COLUMN merged_at;

-- Add encrypted timestamps to workout_predictions
ALTER TABLE workout_predictions ADD COLUMN encrypted_created_at jsonb;
ALTER TABLE workout_predictions ADD COLUMN encrypted_merged_at jsonb;

-- Update workout_exercises to have proper structure for datalist
ALTER TABLE workout_exercises DROP COLUMN IF EXISTS batch_id;
-- Ensure name and category are present and properly structured
ALTER TABLE workout_exercises ALTER COLUMN name SET NOT NULL;
ALTER TABLE workout_exercises ALTER COLUMN category SET NOT NULL;

-- Add a unique constraint to prevent duplicate exercise names
ALTER TABLE workout_exercises ADD CONSTRAINT unique_exercise_name UNIQUE (name);