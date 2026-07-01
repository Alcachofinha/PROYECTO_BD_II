-- File: OPTIMIZATION/06_validate_indexes.sql
-- Lists indexes created in the BD_VOTING schema
-- Run connected as BD_VOTING

SET LINESIZE 200;
SET PAGESIZE 100;

PROMPT Indexes by table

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