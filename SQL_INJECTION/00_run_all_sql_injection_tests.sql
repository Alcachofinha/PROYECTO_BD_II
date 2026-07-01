-- File: SQL_INJECTION/00_run_all_sql_injection_tests.sql
-- Runs SQL injection prevention tests
-- Run connected as BD_VOTING

SET SERVEROUTPUT ON;
SET LINESIZE 200;
SET PAGESIZE 100;

PROMPT Running SQL injection risk notes
@01_injection_risk_notes.sql

PROMPT Running static SQL injection attempt test
@02_test_static_sql_injection_attempt.sql

PROMPT Running package input injection attempt test
@03_test_package_input_injection_attempt.sql

PROMPT Running dynamic SQL prevention validation
@04_dynamic_sql_prevention_notes.sql

PROMPT SQL injection validation finished