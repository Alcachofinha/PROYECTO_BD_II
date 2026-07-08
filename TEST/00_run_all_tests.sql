-- File: TEST/00_run_all_tests.sql
-- Runs all database tests
-- Some tests intentionally produce expected errors

SET SERVEROUTPUT ON;
SET ECHO ON;

PROMPT Running general object, data and PL/SQL validation
@@01_test_objects_and_data.sql

PROMPT Running UNIQUE constraint test
PROMPT Expected error: ORA-00001
@@02_test_unique_vote.sql

PROMPT Running CHECK constraint test
PROMPT Expected error: ORA-02290
@@03_test_check_constraint.sql

PROMPT Running FOREIGN KEY constraint test
PROMPT Expected error: ORA-02291
@@04_test_foreign_key.sql

PROMPT Running PL/SQL duplicated vote test
PROMPT Expected error: ORA-20003
@@05_test_plsql_vote_duplicate.sql

PROMPT Running valid vote with rollback test
@@06_test_valid_vote_with_rollback.sql

PROMPT Running audit vote with rollback test
@@08_test_audit_vote_with_rollback.sql

PROMPT Running invalid vote without target test
PROMPT Expected error: ORA-20001
@@07_test_invalid_vote_without_target.sql

PROMPT Test execution finished
