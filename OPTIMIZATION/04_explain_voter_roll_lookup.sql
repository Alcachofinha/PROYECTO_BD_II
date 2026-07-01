-- File: OPTIMIZATION/04_explain_voter_roll_lookup.sql
-- Analyzes voter lookup inside a voter roll
-- Run connected as BD_VOTING

SET LINESIZE 200;
SET PAGESIZE 100;

DELETE FROM plan_table
WHERE statement_id = 'VOTER_LOOKUP';

EXPLAIN PLAN
SET STATEMENT_ID = 'VOTER_LOOKUP'
FOR
SELECT
    ep.process_code,
    vr.roll_code,
    v.voter_code,
    v.document_number,
    v.full_name,
    v.is_authorized,
    v.vote_status
FROM voter v
JOIN voter_roll vr
    ON vr.voter_roll_id = v.voter_roll_id
JOIN election_process ep
    ON ep.election_process_id = vr.election_process_id
WHERE ep.process_code = 'PROC-ATC-COMMITTEE-2026'
  AND v.voter_code = 'VOT-ATC-004';

SELECT *
FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, 'VOTER_LOOKUP', 'BASIC +PREDICATE +COST'));