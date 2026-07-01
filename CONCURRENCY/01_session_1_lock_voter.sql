-- File: CONCURRENCY/01_session_1_lock_voter.sql
-- Session 1: locks a voter row and keeps the transaction open
-- Run connected as BD_VOTING

SET SERVEROUTPUT ON;

PROMPT Session 1 locking voter VOT-ATC-004

SELECT
    v.voter_id,
    v.voter_code,
    v.full_name,
    v.vote_status
FROM voter v
WHERE v.voter_code = 'VOT-ATC-004'
FOR UPDATE OF v.vote_status;

PROMPT Voter row locked.
PROMPT Do not execute COMMIT or ROLLBACK yet.
PROMPT Keep this session open while running session 2.