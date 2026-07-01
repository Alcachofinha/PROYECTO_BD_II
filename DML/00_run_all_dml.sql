-- Runs all DML scripts in order

@01_insert_catalogs.sql
@02_insert_clients_requests_processes.sql
@03_insert_candidates_options_voters.sql
@04_insert_votes_results_fees_audit.sql