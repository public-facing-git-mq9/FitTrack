-- Remove encrypted_session_id column as it presents a vulnerability
-- session_id must remain plaintext for foreign key relationships
ALTER TABLE workout_predictions
DROP COLUMN encrypted_session_id;