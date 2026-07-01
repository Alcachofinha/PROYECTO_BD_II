-- File: VALIDATION/02_validate_security.sql
-- Validates object privileges granted by BD_VOTING
-- Run connected as BD_VOTING

PROMPT Object privileges granted to voting roles

SELECT
    grantee,
    table_name,
    privilege
FROM user_tab_privs_made
WHERE grantee LIKE 'ROLE_VOTING%'
ORDER BY grantee, table_name, privilege;

PROMPT Privilege count by role

SELECT
    grantee,
    COUNT(*) AS total_privileges
FROM user_tab_privs_made
WHERE grantee LIKE 'ROLE_VOTING%'
GROUP BY grantee
ORDER BY grantee;

PROMPT Package execution grants

SELECT
    grantee,
    table_name AS object_name,
    privilege
FROM user_tab_privs_made
WHERE table_name = 'PKG_VOTE_PROCESSING'
ORDER BY grantee;