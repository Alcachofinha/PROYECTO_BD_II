-- File: SECURITY/04_grant_object_privileges_as_bd_voting.sql
-- Grants object privileges from BD_VOTING schema to Oracle roles
-- Run connected as BD_VOTING after DDL and PL/SQL scripts

PROMPT Granting privileges to ROLE_VOTING_READER

GRANT SELECT ON election_type TO role_voting_reader;
GRANT SELECT ON election_process TO role_voting_reader;
GRANT SELECT ON candidate TO role_voting_reader;
GRANT SELECT ON voting_option TO role_voting_reader;
GRANT SELECT ON election_result TO role_voting_reader;

PROMPT Granting privileges to ROLE_VOTING_OPERATOR

GRANT SELECT ON election_process TO role_voting_operator;
GRANT SELECT ON voter_roll TO role_voting_operator;
GRANT SELECT ON voter TO role_voting_operator;
GRANT SELECT ON candidate TO role_voting_operator;
GRANT SELECT ON voting_option TO role_voting_operator;
GRANT EXECUTE ON pkg_vote_processing TO role_voting_operator;

PROMPT Granting privileges to ROLE_VOTING_AUDITOR

GRANT SELECT ON client_organization TO role_voting_auditor;
GRANT SELECT ON election_type TO role_voting_auditor;
GRANT SELECT ON currency TO role_voting_auditor;
GRANT SELECT ON election_request TO role_voting_auditor;
GRANT SELECT ON election_process TO role_voting_auditor;
GRANT SELECT ON candidate TO role_voting_auditor;
GRANT SELECT ON voting_option TO role_voting_auditor;
GRANT SELECT ON voter_roll TO role_voting_auditor;
GRANT SELECT ON voter TO role_voting_auditor;
GRANT SELECT ON electronic_vote TO role_voting_auditor;
GRANT SELECT ON election_result TO role_voting_auditor;
GRANT SELECT ON system_user TO role_voting_auditor;
GRANT SELECT ON audit_record TO role_voting_auditor;
GRANT SELECT ON service_fee TO role_voting_auditor;

PROMPT Granting privileges to ROLE_VOTING_ADMIN

GRANT SELECT, INSERT, UPDATE, DELETE ON client_organization TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON election_type TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON currency TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON election_request TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON election_process TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON candidate TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON voting_option TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON voter_roll TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON voter TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON electronic_vote TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON election_result TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON system_user TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON audit_record TO role_voting_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON service_fee TO role_voting_admin;

GRANT EXECUTE ON pkg_vote_processing TO role_voting_admin;

PROMPT Object privileges granted successfully