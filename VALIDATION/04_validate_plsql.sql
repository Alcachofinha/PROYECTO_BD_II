-- File: VALIDATION/04_validate_plsql.sql
-- Validates PL/SQL objects
-- Run connected as BD_VOTING

PROMPT PL/SQL object status

SELECT
    object_name,
    object_type,
    status
FROM user_objects
WHERE object_type IN (
    'PACKAGE',
    'PACKAGE BODY',
    'TRIGGER',
    'PROCEDURE',
    'FUNCTION'
)
ORDER BY object_type, object_name;

PROMPT Compilation errors

SELECT
    name,
    type,
    line,
    position,
    text
FROM user_errors
ORDER BY name, sequence;

PROMPT Package function validation

SELECT
    pkg_vote_processing.is_voter_authorized(
        'PROC-UNMSM-RECTOR-2026',
        'VOT-UNMSM-001'
    ) AS is_authorized
FROM dual;

SELECT
    pkg_vote_processing.has_voter_already_voted(
        'PROC-UNMSM-RECTOR-2026',
        'VOT-UNMSM-001'
    ) AS already_voted
FROM dual;