-- File: VALIDATION/00_run_all_validation.sql
-- Runs all final validation scripts
-- Run connected as BD_VOTING

SET SERVEROUTPUT ON;
SET LINESIZE 200;
SET PAGESIZE 100;

PROMPT Running schema validation
@@01_validate_schema.sql

PROMPT Running security validation
@@02_validate_security.sql

PROMPT Running index validation
@@03_validate_indexes.sql

PROMPT Running PL/SQL validation
@@04_validate_plsql.sql

PROMPT Running data quality validation
@@05_validate_data_quality.sql

PROMPT Final validation finished
