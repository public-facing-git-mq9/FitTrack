-- Fix Critical RLS Policy Issues

-- 1. Block public reads on auth_attempts table
CREATE POLICY "Block public reads on auth_attempts" 
ON auth_attempts 
FOR SELECT 
USING (false);

-- 2. Block public reads on data_deletion_requests table
CREATE POLICY "Block public reads on deletion requests" 
ON data_deletion_requests 
FOR SELECT 
USING (false);

-- 3. Add missing UPDATE policy for workout_sessions
CREATE POLICY "Users can update their own sessions"
ON workout_sessions 
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 4. Add input validation constraints on tracking tables
ALTER TABLE form_interactions 
ADD CONSTRAINT input_value_length CHECK (length(input_value) <= 1000);

ALTER TABLE form_interactions
ADD CONSTRAINT input_name_length CHECK (length(input_name) <= 200);

ALTER TABLE section_timings
ADD CONSTRAINT section_name_length CHECK (length(section_name) <= 100);

ALTER TABLE section_timings
ADD CONSTRAINT time_spent_reasonable CHECK (time_spent_seconds >= 0 AND time_spent_seconds <= 86400);

-- 5. Add constraints to prevent data pollution in auth_attempts
ALTER TABLE auth_attempts
ADD CONSTRAINT email_length CHECK (length(email) <= 255);

ALTER TABLE auth_attempts
ADD CONSTRAINT fraud_score_valid CHECK (fraud_score >= 0 AND fraud_score <= 100);

-- 6. Add constraints on data_deletion_requests
ALTER TABLE data_deletion_requests
ADD CONSTRAINT email_length_deletion CHECK (length(email) <= 255);

ALTER TABLE data_deletion_requests
ADD CONSTRAINT reason_length CHECK (length(reason) <= 500);

ALTER TABLE data_deletion_requests
ADD CONSTRAINT additional_details_length CHECK (length(additional_details) <= 5000);