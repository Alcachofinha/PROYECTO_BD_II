-- File: ADMIN/00_run_all_admin.sql
-- Runs administrative scripts for BD_VOTING user setup.
-- Run connected as SYSTEM.
--
-- Purpose:
-- 1. Create the BD_VOTING database user.
-- 2. Grant the minimum privileges required to build the schema.
-- 3. Validate that the user was created correctly.
--
-- Note:
-- This script is intended for a fresh installation.
-- If BD_VOTING already exists, review ADMIN/01_create_bd_voting_user.sql first.

PROMPT =====================================================
PROMPT Creating BD_VOTING Oracle user
PROMPT =====================================================

@@01_create_bd_voting_user.sql

PROMPT =====================================================
PROMPT Validating BD_VOTING Oracle user and schema
PROMPT =====================================================

@@02_validate_bd_voting_user.sql

PROMPT =====================================================
PROMPT Administrative setup finished
PROMPT =====================================================
