-- File: SECURITY/02_create_security_roles_users.sql
-- Creates Oracle roles and demo users for the voting system
-- Run connected as SYSTEM
-- Replace change_me before using these users in a real environment

SET SERVEROUTPUT ON;

DECLARE
    PROCEDURE create_role_if_missing (
        p_role_name IN VARCHAR2
    ) IS
        v_count NUMBER;
    BEGIN
        SELECT COUNT(*)
        INTO v_count
        FROM dba_roles
        WHERE role = UPPER(p_role_name);

        IF v_count = 0 THEN
            EXECUTE IMMEDIATE 'CREATE ROLE ' || p_role_name;
            DBMS_OUTPUT.PUT_LINE('Role created: ' || p_role_name);
        ELSE
            DBMS_OUTPUT.PUT_LINE('Role already exists: ' || p_role_name);
        END IF;
    END;

    PROCEDURE create_user_if_missing (
        p_user_name IN VARCHAR2
    ) IS
        v_count NUMBER;
    BEGIN
        SELECT COUNT(*)
        INTO v_count
        FROM dba_users
        WHERE username = UPPER(p_user_name);

        IF v_count = 0 THEN
            EXECUTE IMMEDIATE
                'CREATE USER ' || p_user_name ||
                ' IDENTIFIED BY change_me ' ||
                ' DEFAULT TABLESPACE users ' ||
                ' TEMPORARY TABLESPACE temp ' ||
                ' PROFILE voting_secure_profile ' ||
                ' ACCOUNT UNLOCK';

            DBMS_OUTPUT.PUT_LINE('User created: ' || p_user_name);
        ELSE
            EXECUTE IMMEDIATE
                'ALTER USER ' || p_user_name ||
                ' PROFILE voting_secure_profile ACCOUNT UNLOCK';

            DBMS_OUTPUT.PUT_LINE('User already exists, profile updated: ' || p_user_name);
        END IF;
    END;
BEGIN
    create_role_if_missing('role_voting_reader');
    create_role_if_missing('role_voting_operator');
    create_role_if_missing('role_voting_auditor');
    create_role_if_missing('role_voting_admin');

    create_user_if_missing('voting_reader');
    create_user_if_missing('voting_operator');
    create_user_if_missing('voting_auditor');
    create_user_if_missing('voting_admin');
END;
/

GRANT CREATE SESSION TO voting_reader;
GRANT CREATE SESSION TO voting_operator;
GRANT CREATE SESSION TO voting_auditor;
GRANT CREATE SESSION TO voting_admin;

GRANT role_voting_reader TO voting_reader;
GRANT role_voting_operator TO voting_operator;
GRANT role_voting_auditor TO voting_auditor;
GRANT role_voting_admin TO voting_admin;