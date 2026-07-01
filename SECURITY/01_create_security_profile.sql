-- File: SECURITY/01_create_security_profile.sql
-- Creates a security profile for voting system users
-- Run connected as SYSTEM

SET SERVEROUTPUT ON;

BEGIN
    EXECUTE IMMEDIATE 'ALTER SYSTEM SET RESOURCE_LIMIT = TRUE';
    DBMS_OUTPUT.PUT_LINE('RESOURCE_LIMIT enabled.');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('RESOURCE_LIMIT was not changed: ' || SQLERRM);
END;
/

DECLARE
    v_count NUMBER;
BEGIN
    SELECT COUNT(*)
    INTO v_count
    FROM dba_profiles
    WHERE profile = 'VOTING_SECURE_PROFILE';

    IF v_count = 0 THEN
        EXECUTE IMMEDIATE '
            CREATE PROFILE voting_secure_profile LIMIT
                FAILED_LOGIN_ATTEMPTS 3
                PASSWORD_LOCK_TIME 1
                PASSWORD_LIFE_TIME 60
                PASSWORD_GRACE_TIME 10
                SESSIONS_PER_USER 3
                IDLE_TIME 30
        ';
        DBMS_OUTPUT.PUT_LINE('Profile VOTING_SECURE_PROFILE created.');
    ELSE
        EXECUTE IMMEDIATE '
            ALTER PROFILE voting_secure_profile LIMIT
                FAILED_LOGIN_ATTEMPTS 3
                PASSWORD_LOCK_TIME 1
                PASSWORD_LIFE_TIME 60
                PASSWORD_GRACE_TIME 10
                SESSIONS_PER_USER 3
                IDLE_TIME 30
        ';
        DBMS_OUTPUT.PUT_LINE('Profile VOTING_SECURE_PROFILE updated.');
    END IF;
END;
/