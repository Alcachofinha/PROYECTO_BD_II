-- File: AUDIT/01_transaction_audit_validation.sql
-- Validates transaction audit records in AUDIT_RECORD
-- Run connected as BD_VOTING

SET SERVEROUTPUT ON;
SET LINESIZE 200;
SET PAGESIZE 100;

PROMPT Transaction audit records by operation type

SELECT
    operation_type,
    COUNT(*) AS total_records
FROM audit_record
GROUP BY operation_type
ORDER BY operation_type;

PROMPT Audit records by affected table

SELECT
    affected_table_name,
    COUNT(*) AS total_records
FROM audit_record
GROUP BY affected_table_name
ORDER BY affected_table_name;

PROMPT Recent audit records

SELECT
    audit_record_id,
    election_process_id,
    affected_table_name,
    affected_record_id,
    operation_type,
    operation_timestamp,
    old_value,
    new_value
FROM audit_record
ORDER BY audit_record_id DESC
FETCH FIRST 10 ROWS ONLY;

PROMPT Voting audit consistency

SELECT
    ar.audit_record_id,
    ar.affected_table_name,
    ar.affected_record_id,
    ar.operation_type,
    ar.new_value
FROM audit_record ar
WHERE ar.operation_type = 'CAST_VOTE'
ORDER BY ar.audit_record_id DESC;