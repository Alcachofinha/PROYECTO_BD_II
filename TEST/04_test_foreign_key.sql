-- File: tests/04_test_foreign_key.sql
-- Tests foreign key integrity

SAVEPOINT before_fk_test;

INSERT INTO election_process (
election_request_id,
election_type_id,
process_code,
process_name,
start_timestamp,
end_timestamp,
status,
social_impact_statement,
paper_saving_estimate
) VALUES (
999999,
999999,
'PROC-INVALID-FK',
'Invalid Foreign Key Test',
SYSTIMESTAMP,
SYSTIMESTAMP + INTERVAL '1' HOUR,
'SCHEDULED',
'Invalid foreign key test.',
0
);

ROLLBACK TO before_fk_test;