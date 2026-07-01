-- Generado por Oracle SQL Developer Data Modeler 24.3.1.351.0831
--   en:        2026-06-16 12:45:17 PET
--   sitio:      Oracle Database 21c
--   tipo:      Oracle Database 21c



-- predefined type, no DDL - MDSYS.SDO_GEOMETRY

-- predefined type, no DDL - XMLTYPE

CREATE TABLE audit_record 
    ( 
     audit_record_id     NUMBER (12)  NOT NULL , 
     system_user_id      NUMBER (12) , 
     election_process_id NUMBER (12) , 
     affected_table_name VARCHAR2 (128)  NOT NULL , 
     affected_record_id  VARCHAR2 (64) , 
     operation_type      VARCHAR2 (30)  NOT NULL , 
     operation_timestamp TIMESTAMP  NOT NULL , 
     old_value           CLOB , 
     new_value           CLOB , 
     client_ip           VARCHAR2 (45) 
    ) 
;
CREATE INDEX ix_audit_record_user ON audit_record 
    ( 
     system_user_id ASC 
    ) 
;
CREATE INDEX ix_audit_record_process ON audit_record 
    ( 
     election_process_id ASC 
    ) 
;

ALTER TABLE audit_record 
    ADD CONSTRAINT pk_audit_record PRIMARY KEY ( audit_record_id ) ;

CREATE TABLE candidate 
    ( 
     candidate_id        NUMBER (12)  NOT NULL , 
     election_process_id NUMBER (12)  NOT NULL , 
     candidate_code      VARCHAR2 (30)  NOT NULL , 
     candidate_name      VARCHAR2 (200)  NOT NULL , 
     candidate_list_name VARCHAR2 (150) , 
     profile_summary     VARCHAR2 (1000) , 
     display_order       NUMBER (5) , 
     status              VARCHAR2 (20)  NOT NULL 
    ) 
;
CREATE INDEX ix_candidate_process ON candidate 
    ( 
     election_process_id ASC 
    ) 
;

ALTER TABLE candidate 
    ADD CONSTRAINT ck_candidate_status 
    CHECK (status IN ('ACTIVE','INACTIVE','WITHDRAWN'))
;
ALTER TABLE candidate 
    ADD CONSTRAINT pk_candidate PRIMARY KEY ( candidate_id ) ;

ALTER TABLE candidate 
    ADD CONSTRAINT uk_candidate_process_code UNIQUE ( election_process_id , candidate_code ) ;

CREATE TABLE client_organization 
    ( 
     client_organization_id     NUMBER (12)  NOT NULL , 
     legal_name                 VARCHAR2 (200)  NOT NULL , 
     trade_name                 VARCHAR2 (150) , 
     tax_identifier             VARCHAR2 (30)  NOT NULL , 
     organization_type          VARCHAR2 (50)  NOT NULL , 
     country_code               CHAR (2)  NOT NULL , 
     contact_email              VARCHAR2 (150) , 
     status                     VARCHAR2 (20)  NOT NULL , 
     sdg_alignment_code         VARCHAR2 (20) , 
     social_responsibility_goal VARCHAR2 (500) 
    ) 
;

ALTER TABLE client_organization 
    ADD CONSTRAINT ck_client_org_status 
    CHECK (status IN ('ACTIVE','INACTIVE','SUSPENDED'))
;
ALTER TABLE client_organization 
    ADD CONSTRAINT pk_client_organization PRIMARY KEY ( client_organization_id ) ;

ALTER TABLE client_organization 
    ADD CONSTRAINT uk_client_org_tax_identifier UNIQUE ( tax_identifier ) ;

CREATE TABLE currency 
    ( 
     currency_id       NUMBER (12)  NOT NULL , 
     currency_code     CHAR (3)  NOT NULL , 
     currency_name     VARCHAR2 (100)  NOT NULL , 
     currency_symbol   VARCHAR2 (10) , 
     decimal_precision NUMBER (2)  NOT NULL , 
     is_active         CHAR (1)  NOT NULL 
    ) 
;

ALTER TABLE currency 
    ADD CONSTRAINT ck_currency_active 
    CHECK (is_active IN ('Y','N'))
;
ALTER TABLE currency 
    ADD CONSTRAINT pk_currency PRIMARY KEY ( currency_id ) ;

ALTER TABLE currency 
    ADD CONSTRAINT uk_currency_code UNIQUE ( currency_code ) ;

CREATE TABLE election_process 
    ( 
     election_process_id     NUMBER (12)  NOT NULL , 
     election_request_id     NUMBER (12)  NOT NULL , 
     election_type_id        NUMBER (12)  NOT NULL , 
     process_code            VARCHAR2 (30)  NOT NULL , 
     process_name            VARCHAR2 (200)  NOT NULL , 
     start_timestamp         TIMESTAMP  NOT NULL , 
     end_timestamp           TIMESTAMP  NOT NULL , 
     status                  VARCHAR2 (30)  NOT NULL , 
     social_impact_statement VARCHAR2 (500) , 
     paper_saving_estimate   NUMBER (12,2) 
    ) 
;
CREATE INDEX ix_election_process_type ON election_process 
    ( 
     election_type_id ASC 
    ) 
;

ALTER TABLE election_process 
    ADD CONSTRAINT ck_election_process_period 
    CHECK (start_timestamp < end_timestamp)
;


ALTER TABLE election_process 
    ADD CONSTRAINT ck_election_process_status 
    CHECK (status IN ('DRAFT','SCHEDULED','ACTIVE','CLOSED','CANCELLED'))
;
ALTER TABLE election_process 
    ADD CONSTRAINT pk_election_process PRIMARY KEY ( election_process_id ) ;

ALTER TABLE election_process 
    ADD CONSTRAINT uk_election_process_request UNIQUE ( election_request_id ) ;

ALTER TABLE election_process 
    ADD CONSTRAINT uk_election_process_code UNIQUE ( process_code ) ;

CREATE TABLE election_request 
    ( 
     election_request_id        NUMBER (12)  NOT NULL , 
     client_organization_id     NUMBER (12)  NOT NULL , 
     requested_election_type_id NUMBER (12) , 
     request_code               VARCHAR2 (30)  NOT NULL , 
     request_title              VARCHAR2 (200)  NOT NULL , 
     requested_start_date       DATE , 
     requested_end_date         DATE , 
     estimated_voter_count      NUMBER (10) , 
     status                     VARCHAR2 (30)  NOT NULL , 
     requested_at               TIMESTAMP  NOT NULL 
    ) 
;
CREATE INDEX ix_election_request_client_org ON election_request 
    ( 
     client_organization_id ASC 
    ) 
;
CREATE INDEX ix_election_request_type ON election_request 
    ( 
     requested_election_type_id ASC 
    ) 
;

ALTER TABLE election_request 
    ADD CONSTRAINT ck_election_request_status 
    CHECK (status IN ('PENDING','APPROVED','REJECTED','CANCELLED'))
;
ALTER TABLE election_request 
    ADD CONSTRAINT pk_election_request PRIMARY KEY ( election_request_id ) ;

ALTER TABLE election_request 
    ADD CONSTRAINT uk_election_request_code UNIQUE ( request_code ) ;

CREATE TABLE election_result 
    ( 
     election_result_id      NUMBER (12)  NOT NULL , 
     election_process_id     NUMBER (12)  NOT NULL , 
     candidate_id            NUMBER (12) , 
     voting_option_id        NUMBER (12) , 
     total_votes             NUMBER (12)  NOT NULL , 
     vote_percentage         NUMBER (6,3) , 
     result_rank             NUMBER (5) , 
     is_winner               CHAR (1)  NOT NULL , 
     consolidation_timestamp TIMESTAMP  NOT NULL , 
     published_timestamp     TIMESTAMP 
    ) 
;
CREATE INDEX ix_election_result_process ON election_result 
    ( 
     election_process_id ASC 
    ) 
;
CREATE INDEX ix_election_result_candidate ON election_result 
    ( 
     candidate_id ASC 
    ) 
;
CREATE INDEX ix_election_result_option ON election_result 
    ( 
     voting_option_id ASC 
    ) 
;

ALTER TABLE election_result 
    ADD CONSTRAINT ck_election_result_winner 
    CHECK (is_winner IN ('Y','N'))
;


ALTER TABLE election_result 
    ADD CONSTRAINT ck_election_result_target 
    CHECK (candidate_id IS NOT NULL OR voting_option_id IS NOT NULL)
;
ALTER TABLE election_result 
    ADD CONSTRAINT pk_election_result PRIMARY KEY ( election_result_id ) ;

CREATE TABLE election_type 
    ( 
     election_type_id     NUMBER (12)  NOT NULL , 
     type_code            VARCHAR2 (30)  NOT NULL , 
     type_name            VARCHAR2 (100)  NOT NULL , 
     voting_modality      VARCHAR2 (30)  NOT NULL , 
     max_choices_per_vote NUMBER (3)  NOT NULL , 
     allow_blank_vote     CHAR (1)  NOT NULL , 
     is_active            CHAR (1)  NOT NULL 
    ) 
;

ALTER TABLE election_type 
    ADD CONSTRAINT ck_election_type_blank_vote 
    CHECK (allow_blank_vote IN ('Y','N'))
;


ALTER TABLE election_type 
    ADD CONSTRAINT ck_election_type_active 
    CHECK (is_active IN ('Y','N'))
;


ALTER TABLE election_type 
    ADD CONSTRAINT ck_election_type_max_choices 
    CHECK (max_choices_per_vote > 0)
;
ALTER TABLE election_type 
    ADD CONSTRAINT pk_election_type PRIMARY KEY ( election_type_id ) ;

ALTER TABLE election_type 
    ADD CONSTRAINT uk_election_type_code UNIQUE ( type_code ) ;

CREATE TABLE electronic_vote 
    ( 
     electronic_vote_id  NUMBER (12)  NOT NULL , 
     election_process_id NUMBER (12)  NOT NULL , 
     voter_id            NUMBER (12)  NOT NULL , 
     candidate_id        NUMBER (12) , 
     voting_option_id    NUMBER (12) , 
     vote_timestamp      TIMESTAMP  NOT NULL , 
     vote_hash           VARCHAR2 (128)  NOT NULL , 
     vote_receipt_code   VARCHAR2 (64)  NOT NULL , 
     vote_status         VARCHAR2 (20)  NOT NULL 
    ) 
;
CREATE INDEX ix_electronic_vote_process ON electronic_vote 
    ( 
     election_process_id ASC 
    ) 
;
CREATE INDEX ix_electronic_vote_voter ON electronic_vote 
    ( 
     voter_id ASC 
    ) 
;
CREATE INDEX ix_electronic_vote_candidate ON electronic_vote 
    ( 
     candidate_id ASC 
    ) 
;
CREATE INDEX ix_electronic_vote_option ON electronic_vote 
    ( 
     voting_option_id ASC 
    ) 
;

ALTER TABLE electronic_vote 
    ADD CONSTRAINT ck_electronic_vote_status 
    CHECK (vote_status IN ('VALID','OBSERVED','ANNULLED'))
;


ALTER TABLE electronic_vote 
    ADD CONSTRAINT ck_electronic_vote_target 
    CHECK (candidate_id IS NOT NULL OR voting_option_id IS NOT NULL)
;
ALTER TABLE electronic_vote 
    ADD CONSTRAINT pk_electronic_vote PRIMARY KEY ( electronic_vote_id ) ;

ALTER TABLE electronic_vote 
    ADD CONSTRAINT uk_ev_process_voter UNIQUE ( election_process_id , voter_id ) ;

ALTER TABLE electronic_vote 
    ADD CONSTRAINT uk_electronic_vote_hash UNIQUE ( vote_hash ) ;

ALTER TABLE electronic_vote 
    ADD CONSTRAINT uk_electronic_vote_receipt UNIQUE ( vote_receipt_code ) ;

CREATE TABLE service_fee 
    ( 
     service_fee_id      NUMBER (12)  NOT NULL , 
     election_process_id NUMBER (12)  NOT NULL , 
     currency_id         NUMBER (12)  NOT NULL , 
     fee_code            VARCHAR2 (30)  NOT NULL , 
     base_amount         NUMBER (14,2)  NOT NULL , 
     voter_unit_amount   NUMBER (14,4) , 
     total_amount        NUMBER (14,2)  NOT NULL , 
     tax_amount          NUMBER (14,2) , 
     fee_status          VARCHAR2 (30)  NOT NULL , 
     issued_at           TIMESTAMP  NOT NULL , 
     due_date            DATE 
    ) 
;
CREATE INDEX ix_service_fee_process ON service_fee 
    ( 
     election_process_id ASC 
    ) 
;
CREATE INDEX ix_service_fee_currency ON service_fee 
    ( 
     currency_id ASC 
    ) 
;

ALTER TABLE service_fee 
    ADD CONSTRAINT ck_service_fee_base_amount 
    CHECK (base_amount >= 0)
;


ALTER TABLE service_fee 
    ADD CONSTRAINT ck_service_fee_total_amount 
    CHECK (total_amount >= 0)
;


ALTER TABLE service_fee 
    ADD CONSTRAINT ck_service_fee_tax_amount 
    CHECK (tax_amount IS NULL OR tax_amount >= 0)
;


ALTER TABLE service_fee 
    ADD CONSTRAINT ck_service_fee_status 
    CHECK (fee_status IN ('PENDING','ISSUED','PAID','CANCELLED'))
;
ALTER TABLE service_fee 
    ADD CONSTRAINT pk_service_fee PRIMARY KEY ( service_fee_id ) ;

ALTER TABLE service_fee 
    ADD CONSTRAINT uk_service_fee_code UNIQUE ( fee_code ) ;

CREATE TABLE system_user 
    ( 
     system_user_id         NUMBER (12)  NOT NULL , 
     username               VARCHAR2 (60)  NOT NULL , 
     password_hash          VARCHAR2 (256)  NOT NULL , 
     full_name              VARCHAR2 (200)  NOT NULL , 
     email                  VARCHAR2 (150)  NOT NULL , 
     role_code              VARCHAR2 (40)  NOT NULL , 
     client_organization_id NUMBER (12) , 
     user_status            VARCHAR2 (20)  NOT NULL 
    ) 
;

ALTER TABLE system_user 
    ADD CONSTRAINT ck_system_user_status 
    CHECK (user_status IN ('ACTIVE','INACTIVE','LOCKED'))
;
ALTER TABLE system_user 
    ADD CONSTRAINT pk_system_user PRIMARY KEY ( system_user_id ) ;

ALTER TABLE system_user 
    ADD CONSTRAINT uk_system_user_username UNIQUE ( username ) ;

ALTER TABLE system_user 
    ADD CONSTRAINT uk_system_user_email UNIQUE ( email ) ;

CREATE TABLE voter 
    ( 
     voter_id              NUMBER (12)  NOT NULL , 
     voter_roll_id         NUMBER (12)  NOT NULL , 
     voter_code            VARCHAR2 (30)  NOT NULL , 
     document_type         VARCHAR2 (20)  NOT NULL , 
     document_number       VARCHAR2 (30)  NOT NULL , 
     full_name             VARCHAR2 (200)  NOT NULL , 
     email                 VARCHAR2 (150) , 
     authentication_method VARCHAR2 (30)  NOT NULL , 
     is_authorized         CHAR (1)  NOT NULL , 
     vote_status           VARCHAR2 (20)  NOT NULL 
    ) 
;
CREATE INDEX ix_voter_voter_roll ON voter 
    ( 
     voter_roll_id ASC 
    ) 
;

ALTER TABLE voter 
    ADD CONSTRAINT ck_voter_authorized 
    CHECK (is_authorized IN ('Y','N'))
;


ALTER TABLE voter 
    ADD CONSTRAINT ck_voter_vote_status 
    CHECK (vote_status IN ('PENDING','VOTED','BLOCKED'))
;
ALTER TABLE voter 
    ADD CONSTRAINT pk_voter PRIMARY KEY ( voter_id ) ;

ALTER TABLE voter 
    ADD CONSTRAINT uk_voter_roll_code UNIQUE ( voter_roll_id , voter_code ) ;

ALTER TABLE voter 
    ADD CONSTRAINT uk_voter_roll_document UNIQUE ( voter_roll_id , document_type , document_number ) ;

CREATE TABLE voter_roll 
    ( 
     voter_roll_id          NUMBER (12)  NOT NULL , 
     election_process_id    NUMBER (12)  NOT NULL , 
     roll_code              VARCHAR2 (30)  NOT NULL , 
     roll_name              VARCHAR2 (150)  NOT NULL , 
     authorized_voter_count NUMBER (10) , 
     status                 VARCHAR2 (30)  NOT NULL , 
     locked_at              TIMESTAMP 
    ) 
;

ALTER TABLE voter_roll 
    ADD CONSTRAINT ck_voter_roll_status 
    CHECK (status IN ('DRAFT','OPEN','LOCKED','CLOSED'))
;
ALTER TABLE voter_roll 
    ADD CONSTRAINT pk_voter_roll PRIMARY KEY ( voter_roll_id ) ;

ALTER TABLE voter_roll 
    ADD CONSTRAINT uk_voter_roll_process UNIQUE ( election_process_id ) ;

CREATE TABLE voting_option 
    ( 
     voting_option_id    NUMBER (12)  NOT NULL , 
     election_process_id NUMBER (12)  NOT NULL , 
     option_code         VARCHAR2 (30)  NOT NULL , 
     option_name         VARCHAR2 (200)  NOT NULL , 
     option_description  VARCHAR2 (1000) , 
     display_order       NUMBER (5) , 
     is_blank_option     CHAR (1)  NOT NULL , 
     status              VARCHAR2 (20)  NOT NULL 
    ) 
;
CREATE INDEX ix_voting_option_process ON voting_option 
    ( 
     election_process_id ASC 
    ) 
;

ALTER TABLE voting_option 
    ADD CONSTRAINT ck_voting_option_blank 
    CHECK (is_blank_option IN ('Y','N'))
;


ALTER TABLE voting_option 
    ADD CONSTRAINT ck_voting_option_status 
    CHECK (status IN ('ACTIVE','INACTIVE'))
;
ALTER TABLE voting_option 
    ADD CONSTRAINT pk_voting_option PRIMARY KEY ( voting_option_id ) ;

ALTER TABLE voting_option 
    ADD CONSTRAINT uk_voting_option_process_code UNIQUE ( election_process_id , option_code ) ;

ALTER TABLE audit_record 
    ADD CONSTRAINT fk_audit_record_process FOREIGN KEY 
    ( 
     election_process_id
    ) 
    REFERENCES election_process 
    ( 
     election_process_id
    ) 
;

ALTER TABLE audit_record 
    ADD CONSTRAINT fk_audit_record_system_user FOREIGN KEY 
    ( 
     system_user_id
    ) 
    REFERENCES system_user 
    ( 
     system_user_id
    ) 
;

ALTER TABLE candidate 
    ADD CONSTRAINT fk_candidate_process FOREIGN KEY 
    ( 
     election_process_id
    ) 
    REFERENCES election_process 
    ( 
     election_process_id
    ) 
;

ALTER TABLE election_request 
    ADD CONSTRAINT fk_elec_req_type FOREIGN KEY 
    ( 
     requested_election_type_id
    ) 
    REFERENCES election_type 
    ( 
     election_type_id
    ) 
;

ALTER TABLE election_process 
    ADD CONSTRAINT fk_election_process_request FOREIGN KEY 
    ( 
     election_request_id
    ) 
    REFERENCES election_request 
    ( 
     election_request_id
    ) 
;

ALTER TABLE election_process 
    ADD CONSTRAINT fk_election_process_type FOREIGN KEY 
    ( 
     election_type_id
    ) 
    REFERENCES election_type 
    ( 
     election_type_id
    ) 
;

ALTER TABLE election_request 
    ADD CONSTRAINT fk_election_request_client_org FOREIGN KEY 
    ( 
     client_organization_id
    ) 
    REFERENCES client_organization 
    ( 
     client_organization_id
    ) 
;

ALTER TABLE election_result 
    ADD CONSTRAINT fk_election_result_candidate FOREIGN KEY 
    ( 
     candidate_id
    ) 
    REFERENCES candidate 
    ( 
     candidate_id
    ) 
;

ALTER TABLE election_result 
    ADD CONSTRAINT fk_election_result_option FOREIGN KEY 
    ( 
     voting_option_id
    ) 
    REFERENCES voting_option 
    ( 
     voting_option_id
    ) 
;

ALTER TABLE election_result 
    ADD CONSTRAINT fk_election_result_process FOREIGN KEY 
    ( 
     election_process_id
    ) 
    REFERENCES election_process 
    ( 
     election_process_id
    ) 
;

ALTER TABLE electronic_vote 
    ADD CONSTRAINT fk_electronic_vote_candidate FOREIGN KEY 
    ( 
     candidate_id
    ) 
    REFERENCES candidate 
    ( 
     candidate_id
    ) 
;

ALTER TABLE electronic_vote 
    ADD CONSTRAINT fk_electronic_vote_option FOREIGN KEY 
    ( 
     voting_option_id
    ) 
    REFERENCES voting_option 
    ( 
     voting_option_id
    ) 
;

ALTER TABLE electronic_vote 
    ADD CONSTRAINT fk_electronic_vote_process FOREIGN KEY 
    ( 
     election_process_id
    ) 
    REFERENCES election_process 
    ( 
     election_process_id
    ) 
;

ALTER TABLE electronic_vote 
    ADD CONSTRAINT fk_electronic_vote_voter FOREIGN KEY 
    ( 
     voter_id
    ) 
    REFERENCES voter 
    ( 
     voter_id
    ) 
;

ALTER TABLE service_fee 
    ADD CONSTRAINT fk_service_fee_currency FOREIGN KEY 
    ( 
     currency_id
    ) 
    REFERENCES currency 
    ( 
     currency_id
    ) 
;

ALTER TABLE service_fee 
    ADD CONSTRAINT fk_service_fee_process FOREIGN KEY 
    ( 
     election_process_id
    ) 
    REFERENCES election_process 
    ( 
     election_process_id
    ) 
;

ALTER TABLE system_user 
    ADD CONSTRAINT fk_system_user_client_org FOREIGN KEY 
    ( 
     client_organization_id
    ) 
    REFERENCES client_organization 
    ( 
     client_organization_id
    ) 
;

ALTER TABLE voter_roll 
    ADD CONSTRAINT fk_voter_roll_process FOREIGN KEY 
    ( 
     election_process_id
    ) 
    REFERENCES election_process 
    ( 
     election_process_id
    ) 
;

ALTER TABLE voter 
    ADD CONSTRAINT fk_voter_voter_roll FOREIGN KEY 
    ( 
     voter_roll_id
    ) 
    REFERENCES voter_roll 
    ( 
     voter_roll_id
    ) 
;

ALTER TABLE voting_option 
    ADD CONSTRAINT fk_voting_option_process FOREIGN KEY 
    ( 
     election_process_id
    ) 
    REFERENCES election_process 
    ( 
     election_process_id
    ) 
;



-- Informe de Resumen de Oracle SQL Developer Data Modeler: 
-- 
-- CREATE TABLE                            14
-- CREATE INDEX                            17
-- ALTER TABLE                             74
-- CREATE VIEW                              0
-- ALTER VIEW                               0
-- CREATE PACKAGE                           0
-- CREATE PACKAGE BODY                      0
-- CREATE PROCEDURE                         0
-- CREATE FUNCTION                          0
-- CREATE TRIGGER                           0
-- ALTER TRIGGER                            0
-- CREATE COLLECTION TYPE                   0
-- CREATE STRUCTURED TYPE                   0
-- CREATE STRUCTURED TYPE BODY              0
-- CREATE CLUSTER                           0
-- CREATE CONTEXT                           0
-- CREATE DATABASE                          0
-- CREATE DIMENSION                         0
-- CREATE DIRECTORY                         0
-- CREATE DISK GROUP                        0
-- CREATE ROLE                              0
-- CREATE ROLLBACK SEGMENT                  0
-- CREATE SEQUENCE                          0
-- CREATE MATERIALIZED VIEW                 0
-- CREATE MATERIALIZED VIEW LOG             0
-- CREATE SYNONYM                           0
-- CREATE TABLESPACE                        0
-- CREATE USER                              0
-- 
-- DROP TABLESPACE                          0
-- DROP DATABASE                            0
-- 
-- REDACTION POLICY                         0
-- 
-- ORDS DROP SCHEMA                         0
-- ORDS ENABLE SCHEMA                       0
-- ORDS ENABLE OBJECT                       0
-- 
-- ERRORS                                   0
-- WARNINGS                                 0
