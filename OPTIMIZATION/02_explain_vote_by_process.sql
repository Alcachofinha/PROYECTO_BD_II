-- File: OPTIMIZATION/02_explain_vote_by_process.sql
-- Analyzes vote lookup by election process
-- Run connected as BD_VOTING

SET LINESIZE 200;
SET PAGESIZE 100;

DELETE FROM plan_table
WHERE statement_id = 'VOTE_BY_PROCESS';

EXPLAIN PLAN
SET STATEMENT_ID = 'VOTE_BY_PROCESS'
FOR
SELECT
    ev.electronic_vote_id,
    ep.process_code,
    v.voter_code,
    c.candidate_code,
    vo.option_code,
    ev.vote_timestamp,
    ev.vote_status
FROM electronic_vote ev
JOIN election_process ep
    ON ep.election_process_id = ev.election_process_id
JOIN voter v
    ON v.voter_id = ev.voter_id
LEFT JOIN candidate c
    ON c.candidate_id = ev.candidate_id
LEFT JOIN voting_option vo
    ON vo.voting_option_id = ev.voting_option_id
WHERE ep.process_code = 'PROC-UNMSM-RECTOR-2026';

SELECT *
FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, 'VOTE_BY_PROCESS', 'BASIC +PREDICATE +COST'));