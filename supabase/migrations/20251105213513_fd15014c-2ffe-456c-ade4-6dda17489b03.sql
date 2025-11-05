-- Add completed field to workout_sessions
ALTER TABLE workout_sessions 
ADD COLUMN completed BOOLEAN NOT NULL DEFAULT false;

-- Create table for storing 1RM predictions
CREATE TABLE workout_predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL,
  exercise_name TEXT NOT NULL,
  predicted_1rm NUMERIC NOT NULL,
  formula_weights JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE workout_predictions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for workout_predictions
CREATE POLICY "Users can view their own predictions"
  ON workout_predictions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workout_sessions
      WHERE workout_sessions.id = workout_predictions.session_id
      AND workout_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create predictions for their sessions"
  ON workout_predictions
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_sessions
      WHERE workout_sessions.id = workout_predictions.session_id
      AND workout_sessions.user_id = auth.uid()
    )
  );

-- Add index for performance
CREATE INDEX idx_workout_predictions_session_id ON workout_predictions(session_id);