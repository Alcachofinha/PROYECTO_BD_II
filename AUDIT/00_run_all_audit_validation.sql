-- File: AUDIT/00_run_all_audit_validation.sql
-- Runs transaction audit validation
-- Run connected as BD_VOTING

SET SERVEROUTPUT ON;
SET LINESIZE 200;
SET PAGESIZE 100;

PROMPT Running transaction audit validation
@01_transaction_audit_validation.sql

PROMPT Audit validation finished