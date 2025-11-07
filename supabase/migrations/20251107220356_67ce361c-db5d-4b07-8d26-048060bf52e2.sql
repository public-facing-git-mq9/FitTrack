-- Remove plaintext columns from workout_predictions, keeping session_id as foreign key
ALTER TABLE workout_predictions
DROP COLUMN exercise_name,
DROP COLUMN predicted_1rm,
DROP COLUMN formula_weights;