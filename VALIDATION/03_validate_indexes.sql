-- File: VALIDATION/03_validate_indexes.sql
-- Validates schema indexes and indexed columns
-- Run connected as BD_VOTING

PROMPT Index summary by table

SELECT
    table_name,
    COUNT(*) AS total_indexes
FROM user_indexes
GROUP BY table_name
ORDER BY table_name;

PROMPT Index detail

SELECT
    table_name,
    index_name,
    uniqueness,
    status
FROM user_indexes
ORDER BY table_name, index_name;

PROMPT Indexed columns

SELECT
    ic.table_name,
    ic.index_name,
    ic.column_name,
    ic.column_position
FROM user_ind_columns ic
ORDER BY
    ic.table_name,
    ic.index_name,
    ic.column_position;

PROMPT Unusable indexes

SELECT
    table_name,
    index_name,
    status
FROM user_indexes
WHERE status <> 'VALID'
ORDER BY table_name, index_name;