-- Add encrypted workout type column to workout_sessions
ALTER TABLE workout_sessions ADD COLUMN IF NOT EXISTS encrypted_workout_type JSONB;

-- Add encrypted workout type column to workout_logs for direct type access
ALTER TABLE workout_logs ADD COLUMN IF NOT EXISTS encrypted_workout_type JSONB;