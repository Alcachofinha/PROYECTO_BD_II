-- File: SQL_INJECTION/04_dynamic_sql_prevention_notes.sql
-- Validates that the package does not use dynamic SQL
-- Run connected as BD_VOTING

PROMPT Dynamic SQL prevention validation

PROMPT Searching for EXECUTE IMMEDIATE inside PKG_VOTE_PROCESSING

SELECT
    name,
    type,
    line,
    text
FROM user_source
WHERE name = 'PKG_VOTE_PROCESSING'
  AND UPPER(text) LIKE '%EXECUTE IMMEDIATE%'
ORDER BY type, line;

PROMPT Expected result: no rows selected

PROMPT Searching for DBMS_SQL usage inside PKG_VOTE_PROCESSING

SELECT
    name,
    type,
    line,
    text
FROM user_source
WHERE name = 'PKG_VOTE_PROCESSING'
  AND UPPER(text) LIKE '%DBMS_SQL%'
ORDER BY type, line;

PROMPT Expected result: no rows selected