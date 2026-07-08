-- File: SECURITY/00_run_as_bd_voting.sql
-- Runs security scripts that must be executed as BD_VOTING.
--
-- Purpose:
-- 1. Grant object privileges owned by BD_VOTING.
-- 2. Validate security configuration from the application schema.
--
-- Run connected as:
-- BD_VOTING

PROMPT =====================================================
PROMPT Granting object privileges from BD_VOTING
PROMPT =====================================================

@@04_grant_object_privileges_as_bd_voting.sql

PROMPT =====================================================
PROMPT Validating security as BD_VOTING
PROMPT =====================================================

@@05_validate_security_as_bd_voting.sql

PROMPT =====================================================
PROMPT BD_VOTING security scripts finished
PROMPT =====================================================
