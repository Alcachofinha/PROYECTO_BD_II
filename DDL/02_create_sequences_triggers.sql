-- File: DDL/02_create_sequences_triggers.sql
-- Creates sequences and triggers for automatic primary keys

-- Sequences

CREATE SEQUENCE seq_client_organization
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_election_type
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_currency
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_election_request
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_election_process
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_candidate
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_voting_option
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_voter_roll
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_voter
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_electronic_vote
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_election_result
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_system_user
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_audit_record
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

CREATE SEQUENCE seq_service_fee
START WITH 1
INCREMENT BY 1
NOCACHE
NOCYCLE;

-- Triggers

CREATE OR REPLACE TRIGGER trg_client_organization_bi
BEFORE INSERT ON client_organization
FOR EACH ROW
BEGIN
IF :NEW.client_organization_id IS NULL THEN
:NEW.client_organization_id := seq_client_organization.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_election_type_bi
BEFORE INSERT ON election_type
FOR EACH ROW
BEGIN
IF :NEW.election_type_id IS NULL THEN
:NEW.election_type_id := seq_election_type.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_currency_bi
BEFORE INSERT ON currency
FOR EACH ROW
BEGIN
IF :NEW.currency_id IS NULL THEN
:NEW.currency_id := seq_currency.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_election_request_bi
BEFORE INSERT ON election_request
FOR EACH ROW
BEGIN
IF :NEW.election_request_id IS NULL THEN
:NEW.election_request_id := seq_election_request.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_election_process_bi
BEFORE INSERT ON election_process
FOR EACH ROW
BEGIN
IF :NEW.election_process_id IS NULL THEN
:NEW.election_process_id := seq_election_process.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_candidate_bi
BEFORE INSERT ON candidate
FOR EACH ROW
BEGIN
IF :NEW.candidate_id IS NULL THEN
:NEW.candidate_id := seq_candidate.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_voting_option_bi
BEFORE INSERT ON voting_option
FOR EACH ROW
BEGIN
IF :NEW.voting_option_id IS NULL THEN
:NEW.voting_option_id := seq_voting_option.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_voter_roll_bi
BEFORE INSERT ON voter_roll
FOR EACH ROW
BEGIN
IF :NEW.voter_roll_id IS NULL THEN
:NEW.voter_roll_id := seq_voter_roll.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_voter_bi
BEFORE INSERT ON voter
FOR EACH ROW
BEGIN
IF :NEW.voter_id IS NULL THEN
:NEW.voter_id := seq_voter.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_electronic_vote_bi
BEFORE INSERT ON electronic_vote
FOR EACH ROW
BEGIN
IF :NEW.electronic_vote_id IS NULL THEN
:NEW.electronic_vote_id := seq_electronic_vote.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_election_result_bi
BEFORE INSERT ON election_result
FOR EACH ROW
BEGIN
IF :NEW.election_result_id IS NULL THEN
:NEW.election_result_id := seq_election_result.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_system_user_bi
BEFORE INSERT ON system_user
FOR EACH ROW
BEGIN
IF :NEW.system_user_id IS NULL THEN
:NEW.system_user_id := seq_system_user.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_audit_record_bi
BEFORE INSERT ON audit_record
FOR EACH ROW
BEGIN
IF :NEW.audit_record_id IS NULL THEN
:NEW.audit_record_id := seq_audit_record.NEXTVAL;
END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_service_fee_bi
BEFORE INSERT ON service_fee
FOR EACH ROW
BEGIN
IF :NEW.service_fee_id IS NULL THEN
:NEW.service_fee_id := seq_service_fee.NEXTVAL;
END IF;
END;
/
