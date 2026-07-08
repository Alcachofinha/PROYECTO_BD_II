-- Runs base DML scripts in order
-- This script prepares a clean demo database without preloaded votes.

@@01_insert_catalogs.sql
@@02_insert_clients_requests_processes.sql
@@03_insert_candidates_options_voters.sql

-- Optional demo data with preloaded votes, results, fees and audit records.
-- Execute manually only if required for testing:
-- @04_insert_votes_results_fees_audit.sql
