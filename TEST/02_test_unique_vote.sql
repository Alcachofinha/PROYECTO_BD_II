-- File: TEST/02_test_unique_vote.sql
-- Tests unique vote restriction

SAVEPOINT before_unique_test;

INSERT INTO electronic_vote (
    election_process_id,
    voter_id,
    candidate_id,
    voting_option_id,
    vote_timestamp,
    vote_hash,
    vote_receipt_code,
    vote_status
) VALUES (
    (SELECT election_process_id
     FROM election_process
     WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),

    (SELECT voter_id
     FROM voter
     WHERE voter_code = 'VOT-UNMSM-001'),

    (SELECT candidate_id
     FROM candidate
     WHERE candidate_code = 'CAND-UNMSM-001'),

    NULL,
    SYSTIMESTAMP,
    'HASH-DUPLICATE-TEST-001',
    'RCPT-DUPLICATE-TEST-001',
    'VALID'
);

ROLLBACK TO before_unique_test;