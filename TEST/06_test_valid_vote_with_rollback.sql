-- File: TEST/06_test_valid_vote_with_rollback.sql
-- Tests valid vote registration using SAVEPOINT and ROLLBACK

SET SERVEROUTPUT ON;

PROMPT Testing valid vote with rollback

SAVEPOINT before_valid_vote_test;

PROMPT Voter status before vote

SELECT
    voter_code,
    full_name,
    vote_status
FROM voter
WHERE voter_code = 'VOT-ATC-004';

BEGIN
    pkg_vote_processing.cast_electronic_vote(
        p_process_code   => 'PROC-ATC-COMMITTEE-2026',
        p_voter_code     => 'VOT-ATC-004',
        p_candidate_code => 'CAND-ATC-002',
        p_option_code    => NULL
    );

    DBMS_OUTPUT.PUT_LINE('Vote registered successfully inside test transaction.');
END;
/

PROMPT Voter status after vote

SELECT
    voter_code,
    full_name,
    vote_status
FROM voter
WHERE voter_code = 'VOT-ATC-004';

PROMPT Vote generated during test

SELECT
    ev.electronic_vote_id,
    ep.process_code,
    v.voter_code,
    c.candidate_code,
    ev.vote_status,
    ev.vote_receipt_code
FROM electronic_vote ev
JOIN election_process ep
    ON ep.election_process_id = ev.election_process_id
JOIN voter v
    ON v.voter_id = ev.voter_id
LEFT JOIN candidate c
    ON c.candidate_id = ev.candidate_id
WHERE ep.process_code = 'PROC-ATC-COMMITTEE-2026'
  AND v.voter_code = 'VOT-ATC-004';

ROLLBACK TO before_valid_vote_test;

PROMPT Rollback executed

PROMPT Voter status after rollback

SELECT
    voter_code,
    full_name,
    vote_status
FROM voter
WHERE voter_code = 'VOT-ATC-004';

PROMPT Vote after rollback

SELECT
    ev.electronic_vote_id,
    ep.process_code,
    v.voter_code,
    ev.vote_status
FROM electronic_vote ev
JOIN election_process ep
    ON ep.election_process_id = ev.election_process_id
JOIN voter v
    ON v.voter_id = ev.voter_id
WHERE ep.process_code = 'PROC-ATC-COMMITTEE-2026'
  AND v.voter_code = 'VOT-ATC-004';