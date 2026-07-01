-- File: TEST/08_test_audit_vote_with_rollback.sql
-- Tests audit generation during vote registration using rollback

SET SERVEROUTPUT ON;

PROMPT Testing audit generation with rollback

SAVEPOINT before_audit_vote_test;

PROMPT Audit count before vote

SELECT COUNT(*) AS audit_before
FROM audit_record
WHERE operation_type = 'CAST_VOTE';

BEGIN
    pkg_vote_processing.cast_electronic_vote(
        p_process_code   => 'PROC-ATC-COMMITTEE-2026',
        p_voter_code     => 'VOT-ATC-004',
        p_candidate_code => 'CAND-ATC-002',
        p_option_code    => NULL
    );

    DBMS_OUTPUT.PUT_LINE('Vote and audit record generated inside test transaction.');
END;
/

PROMPT Audit generated during test

SELECT
    audit_record_id,
    election_process_id,
    affected_table_name,
    affected_record_id,
    operation_type,
    old_value,
    new_value
FROM audit_record
WHERE operation_type = 'CAST_VOTE'
ORDER BY audit_record_id DESC;

ROLLBACK TO before_audit_vote_test;

PROMPT Rollback executed

PROMPT Audit count after rollback

SELECT COUNT(*) AS audit_after_rollback
FROM audit_record
WHERE operation_type = 'CAST_VOTE';