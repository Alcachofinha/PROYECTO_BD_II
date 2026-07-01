-- File: tests/01_test_objects_and_data.sql
-- Validates objects, data and PL/SQL package

SELECT object_type, COUNT(*) AS total_objects
FROM user_objects
WHERE object_type IN (
'TABLE',
'INDEX',
'SEQUENCE',
'TRIGGER',
'PACKAGE',
'PACKAGE BODY'
)
GROUP BY object_type
ORDER BY object_type;

SELECT 'currency' AS table_name, COUNT(*) AS total FROM currency
UNION ALL
SELECT 'election_type', COUNT(*) FROM election_type
UNION ALL
SELECT 'client_organization', COUNT(*) FROM client_organization
UNION ALL
SELECT 'election_request', COUNT(*) FROM election_request
UNION ALL
SELECT 'election_process', COUNT(*) FROM election_process
UNION ALL
SELECT 'candidate', COUNT(*) FROM candidate
UNION ALL
SELECT 'voting_option', COUNT(*) FROM voting_option
UNION ALL
SELECT 'voter_roll', COUNT(*) FROM voter_roll
UNION ALL
SELECT 'voter', COUNT(*) FROM voter
UNION ALL
SELECT 'system_user', COUNT(*) FROM system_user
UNION ALL
SELECT 'electronic_vote', COUNT(*) FROM electronic_vote
UNION ALL
SELECT 'election_result', COUNT(*) FROM election_result
UNION ALL
SELECT 'service_fee', COUNT(*) FROM service_fee
UNION ALL
SELECT 'audit_record', COUNT(*) FROM audit_record;

SELECT object_name, object_type, status
FROM user_objects
WHERE object_name = 'PKG_VOTE_PROCESSING'
ORDER BY object_type;

SELECT pkg_vote_processing.is_voter_authorized(
'PROC-UNMSM-RECTOR-2026',
'VOT-UNMSM-001'
) AS is_authorized
FROM dual;

SELECT pkg_vote_processing.has_voter_already_voted(
'PROC-UNMSM-RECTOR-2026',
'VOT-UNMSM-001'
) AS already_voted
FROM dual;
