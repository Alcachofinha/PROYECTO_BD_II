-- File: ADMIN/02_validate_bd_voting_user.sql
-- Validates BD_VOTING user, tablespace quota, roles and privileges
-- Execute this script connected as SYSTEM

PROMPT User information

SELECT
    username,
    default_tablespace,
    temporary_tablespace,
    account_status
FROM dba_users
WHERE username = 'BD_VOTING';

PROMPT Tablespace quota

SELECT
    username,
    tablespace_name,
    max_bytes
FROM dba_ts_quotas
WHERE username = 'BD_VOTING';

PROMPT System privileges

SELECT
    grantee,
    privilege
FROM dba_sys_privs
WHERE grantee = 'BD_VOTING'
ORDER BY privilege;

PROMPT Granted roles

SELECT
    grantee,
    granted_role,
    default_role
FROM dba_role_privs
WHERE grantee = 'BD_VOTING'
ORDER BY granted_role;