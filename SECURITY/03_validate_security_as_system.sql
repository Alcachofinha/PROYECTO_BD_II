-- File: SECURITY/03_validate_security_as_system.sql
-- Validates users, roles, profiles and system privileges
-- Run connected as SYSTEM

PROMPT Security users

SELECT
    username,
    profile,
    default_tablespace,
    temporary_tablespace,
    account_status
FROM dba_users
WHERE username IN (
    'BD_VOTING',
    'VOTING_READER',
    'VOTING_OPERATOR',
    'VOTING_AUDITOR',
    'VOTING_ADMIN'
)
ORDER BY username;

PROMPT Security roles

SELECT
    role
FROM dba_roles
WHERE role LIKE 'ROLE_VOTING%'
ORDER BY role;

PROMPT Granted roles

SELECT
    grantee,
    granted_role,
    default_role
FROM dba_role_privs
WHERE grantee IN (
    'VOTING_READER',
    'VOTING_OPERATOR',
    'VOTING_AUDITOR',
    'VOTING_ADMIN'
)
ORDER BY grantee, granted_role;

PROMPT Security profile limits

SELECT
    profile,
    resource_name,
    resource_type,
    limit
FROM dba_profiles
WHERE profile = 'VOTING_SECURE_PROFILE'
ORDER BY resource_type, resource_name;