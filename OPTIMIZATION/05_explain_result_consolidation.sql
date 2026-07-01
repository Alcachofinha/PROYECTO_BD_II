-- File: OPTIMIZATION/05_explain_result_consolidation.sql
-- Analyzes vote aggregation for result consolidation
-- Run connected as BD_VOTING

SET LINESIZE 200;
SET PAGESIZE 100;

DELETE FROM plan_table
WHERE statement_id = 'RESULT_CONSOLIDATION';

EXPLAIN PLAN
SET STATEMENT_ID = 'RESULT_CONSOLIDATION'
FOR
SELECT
    ev.election_process_id,
    ev.candidate_id,
    ev.voting_option_id,
    COUNT(*) AS total_votes
FROM electronic_vote ev
WHERE ev.vote_status = 'VALID'
  AND ev.election_process_id = (
        SELECT ep.election_process_id
        FROM election_process ep
        WHERE ep.process_code = 'PROC-ATC-COMMITTEE-2026'
  )
GROUP BY
    ev.election_process_id,
    ev.candidate_id,
    ev.voting_option_id;

SELECT *
FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, 'RESULT_CONSOLIDATION', 'BASIC +PREDICATE +COST'));