-- File: BACKUP_RESTORE/03_create_restored_user_as_system.sql
-- Creates a test user for restore validation
-- Run connected as SYSTEM

SET SERVEROUTPUT ON;

DECLARE
    v_count NUMBER;
BEGIN
    SELECT COUNT(*)
    INTO v_count
    FROM dba_users
    WHERE username = 'BD_VOTING_RESTORED';

    IF v_count = 0 THEN
        EXECUTE IMMEDIATE '
            CREATE USER bd_voting_restored IDENTIFIED BY restored123
            DEFAULT TABLESPACE users
            TEMPORARY TABLESPACE temp
            QUOTA UNLIMITED ON users
        ';

        DBMS_OUTPUT.PUT_LINE('User BD_VOTING_RESTORED created.');
    ELSE
        EXECUTE IMMEDIATE '
            ALTER USER bd_voting_restored IDENTIFIED BY restored123
            ACCOUNT UNLOCK
        ';

        DBMS_OUTPUT.PUT_LINE('User BD_VOTING_RESTORED already exists. Password reset and account unlocked.');
    END IF;
END;
/

GRANT CREATE SESSION TO bd_voting_restored;
GRANT CREATE TABLE TO bd_voting_restored;
GRANT CREATE VIEW TO bd_voting_restored;
GRANT CREATE SEQUENCE TO bd_voting_restored;
GRANT CREATE TRIGGER TO bd_voting_restored;
GRANT CREATE PROCEDURE TO bd_voting_restored;

GRANT READ, WRITE ON DIRECTORY DATA_PUMP_DIR TO bd_voting_restored;

PROMPT BD_VOTING_RESTORED user ready.

SELECT
    username,
    default_tablespace,
    temporary_tablespace,
    account_status
FROM dba_users
WHERE username = 'BD_VOTING_RESTORED';

SELECT
    grantee,
    privilege
FROM dba_sys_privs
WHERE grantee = 'BD_VOTING_RESTORED'
ORDER BY privilege;