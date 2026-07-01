-- File: SQL_INJECTION/03_test_package_input_injection_attempt.sql
-- Tests injection-like inputs against the PL/SQL package
-- Run connected as BD_VOTING

SET SERVEROUTPUT ON;

PROMPT Package input injection attempt test

SAVEPOINT before_package_injection_test;

PROMPT Attempt 1: malicious process_code in authorization function

DECLARE
    v_result CHAR(1);
BEGIN
    v_result := pkg_vote_processing.is_voter_authorized(
        p_process_code => 'PROC-ATC-COMMITTEE-2026'' OR ''1''=''1',
        p_voter_code   => 'VOT-ATC-004'
    );

    DBMS_OUTPUT.PUT_LINE('Authorization result: ' || v_result);
    DBMS_OUTPUT.PUT_LINE('Expected result: N or controlled rejection.');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Injection attempt rejected: ' || SQLERRM);
END;
/

PROMPT Attempt 2: malicious process_code in vote procedure

BEGIN
    pkg_vote_processing.cast_electronic_vote(
        p_process_code   => 'PROC-ATC-COMMITTEE-2026'' OR ''1''=''1',
        p_voter_code     => 'VOT-ATC-004',
        p_candidate_code => 'CAND-ATC-002',
        p_option_code    => NULL
    );

    DBMS_OUTPUT.PUT_LINE('Unexpected result: vote was accepted.');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Injection attempt rejected: ' || SQLERRM);
END;
/

PROMPT Attempt 3: malicious candidate_code in vote procedure

BEGIN
    pkg_vote_processing.cast_electronic_vote(
        p_process_code   => 'PROC-ATC-COMMITTEE-2026',
        p_voter_code     => 'VOT-ATC-004',
        p_candidate_code => 'CAND-ATC-002'' OR ''1''=''1',
        p_option_code    => NULL
    );

    DBMS_OUTPUT.PUT_LINE('Unexpected result: vote was accepted.');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Injection attempt rejected: ' || SQLERRM);
END;
/

ROLLBACK TO before_package_injection_test;

PROMPT Rollback executed

PROMPT Checking that no vote was inserted by injection tests

SELECT
    ev.electronic_vote_id,
    ep.process_code,
    v.voter_code,
    ev.vote_status
FROM electronic_vote ev
JOIN election_process ep
    ON ep.election_process_id = ev.election_process_id
JOIN voter v
    ON v.voter_id = ev.voter_id
WHERE ep.process_code = 'PROC-ATC-COMMITTEE-2026'
  AND v.voter_code = 'VOT-ATC-004';

PROMPT Expected result: no rows selected