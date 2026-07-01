-- File: AUDIT/03_database_audit_validation_as_system.sql
-- Validates database audit configuration from dictionary views
-- Run connected as SYSTEM

SET LINESIZE 200;
SET PAGESIZE 100;

PROMPT Statement audit options for BD_VOTING

SELECT
    user_name,
    audit_option,
    success,
    failure
FROM dba_stmt_audit_opts
WHERE user_name = 'BD_VOTING'
ORDER BY audit_option;

PROMPT Object audit options for BD_VOTING objects

SELECT
    owner,
    object_name,
    object_type,
    alt,
    aud,
    com,
    del,
    gra,
    ind,
    ins,
    loc,
    ren,
    sel,
    upd,
    exe
FROM dba_obj_audit_opts
WHERE owner = 'BD_VOTING'
ORDER BY object_name;