-- Remove batch_id from workout_exercises
ALTER TABLE workout_exercises DROP COLUMN batch_id;

-- Remove created_at and completed from workout_logs, add encrypted_completed_at
ALTER TABLE workout_logs DROP COLUMN created_at;
ALTER TABLE workout_logs DROP COLUMN completed;
ALTER TABLE workout_logs ADD COLUMN encrypted_completed_at jsonb;