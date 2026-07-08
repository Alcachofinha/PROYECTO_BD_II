-- File: SECURITY/00_run_as_system.sql
-- Run this script connected as SYSTEM

SET SERVEROUTPUT ON;

PROMPT Creating security profile
@@01_create_security_profile.sql

PROMPT Creating security roles and demo users
@@02_create_security_roles_users.sql

PROMPT Validating Oracle security setup
@@03_validate_security_as_system.sql

PROMPT Security setup as SYSTEM finished
