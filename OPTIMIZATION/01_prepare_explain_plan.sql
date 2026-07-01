-- File: OPTIMIZATION/01_prepare_explain_plan.sql
-- Prepares the session for EXPLAIN PLAN
-- Run connected as BD_VOTING

SET SERVEROUTPUT ON;
SET LINESIZE 200;
SET PAGESIZE 100;

SHOW USER;

PROMPT Checking PLAN_TABLE

SELECT
    table_name
FROM user_tables
WHERE table_name = 'PLAN_TABLE';

PROMPT If PLAN_TABLE does not appear, execute this command once:
PROMPT @?/rdbms/admin/utlxplan.sql