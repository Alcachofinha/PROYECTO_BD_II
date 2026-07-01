-- File: CONCURRENCY/04_check_voter_vote_status.sql
-- Checks voter status and votes after concurrency test
-- Run connected as BD_VOTING

SELECT
    v.voter_code,
    v.full_name,
    v.vote_status
FROM voter v
WHERE v.voter_code = 'VOT-ATC-004';

SELECT
    ev.electronic_vote_id,
    ep.process_code,
    v.voter_code,
    ev.vote_timestamp,
    ev.vote_status
FROM electronic_vote ev
JOIN election_process ep
    ON ep.election_process_id = ev.election_process_id
JOIN voter v
    ON v.voter_id = ev.voter_id
WHERE v.voter_code = 'VOT-ATC-004';