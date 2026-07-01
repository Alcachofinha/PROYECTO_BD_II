-- File: SQL_INJECTION/01_injection_risk_notes.sql
-- SQL injection risk notes
-- This file is documentation. It does not modify the database.

PROMPT SQL Injection Prevention Notes

PROMPT The voting system receives external values such as:
PROMPT - process_code
PROMPT - voter_code
PROMPT - candidate_code
PROMPT - option_code

PROMPT A vulnerable application could concatenate these values into dynamic SQL.
PROMPT This project avoids that risk in the database layer because the PL/SQL package uses static SQL.

PROMPT In static SQL, malicious text is treated as a literal value, not as executable SQL syntax.

PROMPT Example malicious input:
PROMPT PROC-ATC-COMMITTEE-2026' OR '1'='1

PROMPT Expected behavior:
PROMPT The input must not return all rows.
PROMPT The input must not bypass voter validation.
PROMPT The input must not register an invalid vote.