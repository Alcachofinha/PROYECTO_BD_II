-- File: TEST/07_test_invalid_vote_without_target.sql
-- Tests invalid vote without candidate or voting option
-- Expected error: ORA-20001

SET SERVEROUTPUT ON;

PROMPT Testing invalid vote without candidate or voting option
PROMPT Expected error: ORA-20001

SAVEPOINT before_invalid_target_test;

BEGIN
    pkg_vote_processing.cast_electronic_vote(
        p_process_code   => 'PROC-ATC-COMMITTEE-2026',
        p_voter_code     => 'VOT-ATC-004',
        p_candidate_code => NULL,
        p_option_code    => NULL
    );
END;
/

ROLLBACK TO before_invalid_target_test;