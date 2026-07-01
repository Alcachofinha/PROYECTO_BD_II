-- File: OPTIMIZATION/03_explain_results_by_process.sql
-- Analyzes election result lookup by process
-- Run connected as BD_VOTING

SET LINESIZE 200;
SET PAGESIZE 100;

DELETE FROM plan_table
WHERE statement_id = 'RESULTS_BY_PROCESS';

EXPLAIN PLAN
SET STATEMENT_ID = 'RESULTS_BY_PROCESS'
FOR
SELECT
    ep.process_code,
    ep.process_name,
    NVL(c.candidate_name, vo.option_name) AS alternative_name,
    er.total_votes,
    er.vote_percentage,
    er.result_rank,
    er.is_winner
FROM election_result er
JOIN election_process ep
    ON ep.election_process_id = er.election_process_id
LEFT JOIN candidate c
    ON c.candidate_id = er.candidate_id
LEFT JOIN voting_option vo
    ON vo.voting_option_id = er.voting_option_id
WHERE ep.process_code = 'PROC-UNMSM-RECTOR-2026'
ORDER BY er.result_rank;

SELECT *
FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, 'RESULTS_BY_PROCESS', 'BASIC +PREDICATE +COST'));