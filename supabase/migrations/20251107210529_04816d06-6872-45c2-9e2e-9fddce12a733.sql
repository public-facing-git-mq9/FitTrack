-- Add encrypted_user_id to workout_exercises and workout_sessions
ALTER TABLE workout_exercises ADD COLUMN encrypted_user_id TEXT;
ALTER TABLE workout_sessions ADD COLUMN encrypted_user_id TEXT;

-- Add encrypted_name to workout_exercises
ALTER TABLE workout_exercises ADD COLUMN encrypted_name TEXT;

-- Remove plaintext sensitive data from workout_logs (keep only encrypted versions)
ALTER TABLE workout_logs DROP COLUMN exercise_name;
ALTER TABLE workout_logs DROP COLUMN weight;
ALTER TABLE workout_logs DROP COLUMN rpe;