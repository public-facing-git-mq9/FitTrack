-- Add session_token column to data_deletion_requests table
ALTER TABLE public.data_deletion_requests 
ADD COLUMN session_token UUID;

-- Add index for rate limiting queries
CREATE INDEX idx_deletion_requests_session_created 
ON public.data_deletion_requests(session_token, created_at);