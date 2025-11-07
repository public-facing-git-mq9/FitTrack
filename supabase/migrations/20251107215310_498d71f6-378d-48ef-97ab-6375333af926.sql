-- Add foreign key constraint between workout_predictions and workout_sessions
ALTER TABLE workout_predictions
ADD CONSTRAINT workout_predictions_session_id_fkey 
FOREIGN KEY (session_id) 
REFERENCES workout_sessions(id) 
ON DELETE CASCADE;