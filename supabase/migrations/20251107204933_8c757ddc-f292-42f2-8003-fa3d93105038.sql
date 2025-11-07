-- Add encrypted columns to workout_logs table for AES-256-GCM encryption
-- These columns will store encrypted versions of sensitive data

ALTER TABLE workout_logs 
ADD COLUMN IF NOT EXISTS encrypted_exercise_name TEXT,
ADD COLUMN IF NOT EXISTS encrypted_weight TEXT,
ADD COLUMN IF NOT EXISTS encrypted_rpe TEXT,
ADD COLUMN IF NOT EXISTS encryption_key_id TEXT DEFAULT 'v1';

-- Add comment to document encryption strategy
COMMENT ON COLUMN workout_logs.encrypted_exercise_name IS 'AES-256-GCM encrypted exercise name (JSON serialized EncryptedData)';
COMMENT ON COLUMN workout_logs.encrypted_weight IS 'AES-256-GCM encrypted weight value (JSON serialized EncryptedData)';
COMMENT ON COLUMN workout_logs.encrypted_rpe IS 'AES-256-GCM encrypted RPE value (JSON serialized EncryptedData)';
COMMENT ON COLUMN workout_logs.encryption_key_id IS 'Key version identifier for future key rotation';

-- Keep existing columns for backward compatibility and query performance
-- Once all data is migrated, plaintext columns can be dropped in a future migration