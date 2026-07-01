-- File: SECURITY/05_validate_security_as_bd_voting.sql
-- Validates object privileges granted by BD_VOTING
-- Run connected as BD_VOTING

PROMPT Object privileges granted by BD_VOTING

SELECT
    grantee,
    table_name,
    privilege
FROM user_tab_privs_made
WHERE grantee LIKE 'ROLE_VOTING%'
ORDER BY grantee, table_name, privilege;