-- Remove encrypted_user_id column from workout_sessions
-- user_id is already stored in plaintext for RLS policies
ALTER TABLE workout_sessions
DROP COLUMN IF EXISTS encrypted_user_id;

-- Remove all unused tracking and form tables
DROP TABLE IF EXISTS auth_attempts CASCADE;
DROP TABLE IF EXISTS data_deletion_requests CASCADE;
DROP TABLE IF EXISTS form_completion_tracking CASCADE;
DROP TABLE IF EXISTS form_interactions CASCADE;
DROP TABLE IF EXISTS form_submissions CASCADE;
DROP TABLE IF EXISTS section_timings CASCADE;
DROP TABLE IF EXISTS share_click_tracking CASCADE;
DROP TABLE IF EXISTS share_tracking CASCADE;
DROP TABLE IF EXISTS statistics CASCADE;
DROP TABLE IF EXISTS privacy_policy CASCADE;