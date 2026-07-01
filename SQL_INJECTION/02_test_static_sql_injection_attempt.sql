-- File: SQL_INJECTION/02_test_static_sql_injection_attempt.sql
-- Tests that malicious text is treated as a literal value
-- Run connected as BD_VOTING

SET SERVEROUTPUT ON;

PROMPT Static SQL injection attempt test

PROMPT Normal process lookup

SELECT
    process_code,
    process_name
FROM election_process
WHERE process_code = 'PROC-ATC-COMMITTEE-2026';

PROMPT Malicious-looking input treated as literal text

SELECT
    process_code,
    process_name
FROM election_process
WHERE process_code = 'PROC-ATC-COMMITTEE-2026'' OR ''1''=''1';

PROMPT Count using malicious-looking literal

SELECT
    COUNT(*) AS rows_returned
FROM election_process
WHERE process_code = 'PROC-ATC-COMMITTEE-2026'' OR ''1''=''1';

PROMPT Expected result: ROWS_RETURNED = 0