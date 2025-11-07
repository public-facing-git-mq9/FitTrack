-- Add encrypted columns to workout_predictions table using galt-badger-works-obfuscater-v2
ALTER TABLE workout_predictions
ADD COLUMN encrypted_session_id jsonb,
ADD COLUMN encrypted_exercise_name jsonb,
ADD COLUMN encrypted_predicted_1rm jsonb,
ADD COLUMN encrypted_formula_weights jsonb,
ADD COLUMN encryption_key_id text DEFAULT 'galt-badger-works-obfuscater-v2';