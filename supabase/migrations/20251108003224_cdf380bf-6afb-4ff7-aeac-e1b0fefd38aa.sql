-- Add encrypted columns and remove all plaintext data columns
-- workout_predictions: only encrypted data
ALTER TABLE public.workout_predictions
ADD COLUMN encrypted_exercise_name JSONB,
ADD COLUMN encrypted_predicted_1rm JSONB,
ADD COLUMN encrypted_formula_weights JSONB;

COMMENT ON COLUMN public.workout_predictions.encrypted_exercise_name IS 'Encrypted exercise name using EncryptedData structure';
COMMENT ON COLUMN public.workout_predictions.encrypted_predicted_1rm IS 'Encrypted predicted 1RM value using EncryptedData structure';
COMMENT ON COLUMN public.workout_predictions.encrypted_formula_weights IS 'Encrypted formula weights using EncryptedData structure';

-- Remove plaintext columns from workout_predictions
ALTER TABLE public.workout_predictions
DROP COLUMN IF EXISTS exercise_name,
DROP COLUMN IF EXISTS predicted_1rm,
DROP COLUMN IF EXISTS formula_weights;

-- workout_sessions: only encrypted data
ALTER TABLE public.workout_sessions
ADD COLUMN encrypted_workout_type JSONB,
ADD COLUMN encrypted_session_data JSONB;

COMMENT ON COLUMN public.workout_sessions.encrypted_workout_type IS 'Encrypted workout type using EncryptedData structure';
COMMENT ON COLUMN public.workout_sessions.encrypted_session_data IS 'Encrypted session metadata using EncryptedData structure';

-- Remove plaintext column from workout_sessions
ALTER TABLE public.workout_sessions
DROP COLUMN IF EXISTS workout_type;

-- workout_logs: only encrypted data
ALTER TABLE public.workout_logs
ADD COLUMN encrypted_exercise_name JSONB,
ADD COLUMN encrypted_weight JSONB,
ADD COLUMN encrypted_reps JSONB,
ADD COLUMN encrypted_sets JSONB,
ADD COLUMN encrypted_rpe JSONB;

COMMENT ON COLUMN public.workout_logs.encrypted_exercise_name IS 'Encrypted exercise name using EncryptedData structure';
COMMENT ON COLUMN public.workout_logs.encrypted_weight IS 'Encrypted weight value using EncryptedData structure';
COMMENT ON COLUMN public.workout_logs.encrypted_reps IS 'Encrypted reps value using EncryptedData structure';
COMMENT ON COLUMN public.workout_logs.encrypted_sets IS 'Encrypted sets value using EncryptedData structure';
COMMENT ON COLUMN public.workout_logs.encrypted_rpe IS 'Encrypted RPE value using EncryptedData structure';

-- Remove plaintext columns from workout_logs
ALTER TABLE public.workout_logs
DROP COLUMN IF EXISTS exercise_name,
DROP COLUMN IF EXISTS weight,
DROP COLUMN IF EXISTS reps,
DROP COLUMN IF EXISTS sets,
DROP COLUMN IF EXISTS rpe;