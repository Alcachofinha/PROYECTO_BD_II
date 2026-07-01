-- Validates schema objects, constraints, triggers and sequences

SELECT object_type, COUNT(*) AS total_objects
FROM user_objects
WHERE object_type IN (
    'TABLE',
    'INDEX',
    'SEQUENCE',
    'TRIGGER',
    'PACKAGE',
    'PACKAGE BODY'
)
GROUP BY object_type
ORDER BY object_type;

SELECT constraint_type, COUNT(*) AS total_constraints
FROM user_constraints
GROUP BY constraint_type
ORDER BY constraint_type;

SELECT trigger_name, table_name, status
FROM user_triggers
ORDER BY trigger_name;

SELECT sequence_name
FROM user_sequences
ORDER BY sequence_name;