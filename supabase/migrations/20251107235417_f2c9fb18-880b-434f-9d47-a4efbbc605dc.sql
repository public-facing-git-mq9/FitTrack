-- Drop device_sessions table as it collects IP addresses before fraud occurs (GDPR violation)
DROP TABLE IF EXISTS device_sessions;