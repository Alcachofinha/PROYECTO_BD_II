-- File: AUDIT/02_database_audit_template_as_system.sql
-- Database audit template
-- Run connected as SYSTEM only if database auditing is enabled and allowed
-- This script is optional and may vary depending on Oracle version/configuration

PROMPT Database audit template

PROMPT Example: audit user connections
-- AUDIT SESSION BY bd_voting;

PROMPT Example: audit table operations
-- AUDIT SELECT, INSERT, UPDATE, DELETE ON bd_voting.electronic_vote BY ACCESS;
-- AUDIT SELECT, INSERT, UPDATE, DELETE ON bd_voting.audit_record BY ACCESS;

PROMPT Example: audit package execution
-- AUDIT EXECUTE ON bd_voting.pkg_vote_processing BY ACCESS;

PROMPT To disable these audit options:
-- NOAUDIT SESSION BY bd_voting;
-- NOAUDIT SELECT, INSERT, UPDATE, DELETE ON bd_voting.electronic_vote;
-- NOAUDIT SELECT, INSERT, UPDATE, DELETE ON bd_voting.audit_record;
-- NOAUDIT EXECUTE ON bd_voting.pkg_vote_processing;

PROMPT This file is a documented template for database-level auditing.