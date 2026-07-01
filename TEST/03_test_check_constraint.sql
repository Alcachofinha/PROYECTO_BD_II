-- File: tests/03_test_check_constraint.sql
-- Tests CHECK constraint

SAVEPOINT before_check_test;

INSERT INTO currency (
currency_code,
currency_name,
currency_symbol,
decimal_precision,
is_active
) VALUES (
'GBP',
'Pound Sterling',
'£',
2,
'X'
);

ROLLBACK TO before_check_test;
