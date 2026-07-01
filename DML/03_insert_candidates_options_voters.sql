-- File: dml/03_insert_candidates_options_voters.sql
-- Inserts candidates, voting options, voter rolls, voters and users

-- Candidates

INSERT INTO candidate (
election_process_id,
candidate_code,
candidate_name,
candidate_list_name,
profile_summary,
display_order,
status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
'CAND-UNMSM-001',
'Dr. Carlos Mendoza Rivera',
'Academic Renewal',
'Candidate focused on research, transparency and digital transformation.',
1,
'ACTIVE'
);

INSERT INTO candidate (
election_process_id,
candidate_code,
candidate_name,
candidate_list_name,
profile_summary,
display_order,
status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
'CAND-UNMSM-002',
'Dra. Elena Torres Salazar',
'University Future',
'Candidate focused on academic quality, inclusion and modernization.',
2,
'ACTIVE'
);

INSERT INTO candidate (
election_process_id,
candidate_code,
candidate_name,
candidate_list_name,
profile_summary,
display_order,
status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
'CAND-ATC-001',
'Luis Herrera Campos',
'Innovation Team',
'Candidate for the internal corporate committee.',
1,
'ACTIVE'
);

INSERT INTO candidate (
election_process_id,
candidate_code,
candidate_name,
candidate_list_name,
profile_summary,
display_order,
status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
'CAND-ATC-002',
'Maria Fernanda Quiroz',
'People First',
'Candidate focused on employee participation and organizational culture.',
2,
'ACTIVE'
);

-- Voting options

INSERT INTO voting_option (
election_process_id,
option_code,
option_name,
option_description,
display_order,
is_blank_option,
status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
'BLANK-UNMSM',
'Blank Vote',
'Blank vote option for the university election.',
99,
'Y',
'ACTIVE'
);

INSERT INTO voting_option (
election_process_id,
option_code,
option_name,
option_description,
display_order,
is_blank_option,
status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
'OPT-MDD-YES',
'Yes',
'Citizen approves the municipal digital proposal.',
1,
'N',
'ACTIVE'
);

INSERT INTO voting_option (
election_process_id,
option_code,
option_name,
option_description,
display_order,
is_blank_option,
status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
'OPT-MDD-NO',
'No',
'Citizen rejects the municipal digital proposal.',
2,
'N',
'ACTIVE'
);

INSERT INTO voting_option (
election_process_id,
option_code,
option_name,
option_description,
display_order,
is_blank_option,
status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
'BLANK-ATC',
'Blank Vote',
'Blank vote option for the corporate election.',
99,
'Y',
'ACTIVE'
);

-- Voter rolls

INSERT INTO voter_roll (
election_process_id,
roll_code,
roll_name,
authorized_voter_count,
status,
locked_at
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
'ROLL-UNMSM-2026',
'UNMSM Authorized Voter Roll 2026',
4,
'LOCKED',
SYSTIMESTAMP
);

INSERT INTO voter_roll (
election_process_id,
roll_code,
roll_name,
authorized_voter_count,
status,
locked_at
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
'ROLL-MDD-2026',
'Municipal Citizen Voter Roll 2026',
4,
'LOCKED',
SYSTIMESTAMP
);

INSERT INTO voter_roll (
election_process_id,
roll_code,
roll_name,
authorized_voter_count,
status,
locked_at
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
'ROLL-ATC-2026',
'Andean Tech Voter Roll 2026',
4,
'LOCKED',
SYSTIMESTAMP
);

-- Voters

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-UNMSM-2026'),
'VOT-UNMSM-001',
'DNI',
'70000001',
'Ana Lopez Garcia',
'[ana.lopez@unmsm.edu.pe](mailto:ana.lopez@unmsm.edu.pe)',
'EMAIL_OTP',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-UNMSM-2026'),
'VOT-UNMSM-002',
'DNI',
'70000002',
'Bruno Castro Rojas',
'[bruno.castro@unmsm.edu.pe](mailto:bruno.castro@unmsm.edu.pe)',
'EMAIL_OTP',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-UNMSM-2026'),
'VOT-UNMSM-003',
'DNI',
'70000003',
'Carla Reyes Torres',
'[carla.reyes@unmsm.edu.pe](mailto:carla.reyes@unmsm.edu.pe)',
'EMAIL_OTP',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-UNMSM-2026'),
'VOT-UNMSM-004',
'DNI',
'70000004',
'Daniel Vega Flores',
'[daniel.vega@unmsm.edu.pe](mailto:daniel.vega@unmsm.edu.pe)',
'EMAIL_OTP',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-MDD-2026'),
'VOT-MDD-001',
'DNI',
'71000001',
'Elena Ramos Diaz',
'[elena.ramos@mdd.gob.pe](mailto:elena.ramos@mdd.gob.pe)',
'SMS_OTP',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-MDD-2026'),
'VOT-MDD-002',
'DNI',
'71000002',
'Fernando Paredes Soto',
'[fernando.paredes@mdd.gob.pe](mailto:fernando.paredes@mdd.gob.pe)',
'SMS_OTP',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-MDD-2026'),
'VOT-MDD-003',
'DNI',
'71000003',
'Gabriela Molina Ruiz',
'[gabriela.molina@mdd.gob.pe](mailto:gabriela.molina@mdd.gob.pe)',
'SMS_OTP',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-MDD-2026'),
'VOT-MDD-004',
'DNI',
'71000004',
'Hugo Salinas Leon',
'[hugo.salinas@mdd.gob.pe](mailto:hugo.salinas@mdd.gob.pe)',
'SMS_OTP',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-ATC-2026'),
'VOT-ATC-001',
'DNI',
'72000001',
'Isabel Navarro Vega',
'[isabel.navarro@andeantech.com](mailto:isabel.navarro@andeantech.com)',
'CORPORATE_LOGIN',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-ATC-2026'),
'VOT-ATC-002',
'DNI',
'72000002',
'Jorge Medina Torres',
'[jorge.medina@andeantech.com](mailto:jorge.medina@andeantech.com)',
'CORPORATE_LOGIN',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-ATC-2026'),
'VOT-ATC-003',
'DNI',
'72000003',
'Karen Silva Morales',
'[karen.silva@andeantech.com](mailto:karen.silva@andeantech.com)',
'CORPORATE_LOGIN',
'Y',
'PENDING'
);

INSERT INTO voter (
voter_roll_id,
voter_code,
document_type,
document_number,
full_name,
email,
authentication_method,
is_authorized,
vote_status
) VALUES (
(SELECT voter_roll_id FROM voter_roll WHERE roll_code = 'ROLL-ATC-2026'),
'VOT-ATC-004',
'DNI',
'72000004',
'Luis Ortega Pineda',
'[luis.ortega@andeantech.com](mailto:luis.ortega@andeantech.com)',
'CORPORATE_LOGIN',
'Y',
'PENDING'
);

-- System users

INSERT INTO system_user (
username,
password_hash,
full_name,
email,
role_code,
client_organization_id,
user_status
) VALUES (
'admin_unmsm',
'HASH_ADMIN_UNMSM',
'UNMSM System Administrator',
'[admin@unmsm.edu.pe](mailto:admin@unmsm.edu.pe)',
'ORG_ADMIN',
(SELECT client_organization_id FROM client_organization WHERE tax_identifier = '20148092282'),
'ACTIVE'
);

INSERT INTO system_user (
username,
password_hash,
full_name,
email,
role_code,
client_organization_id,
user_status
) VALUES (
'auditor_unmsm',
'HASH_AUDITOR_UNMSM',
'UNMSM Election Auditor',
'[auditor@unmsm.edu.pe](mailto:auditor@unmsm.edu.pe)',
'AUDITOR',
(SELECT client_organization_id FROM client_organization WHERE tax_identifier = '20148092282'),
'ACTIVE'
);

INSERT INTO system_user (
username,
password_hash,
full_name,
email,
role_code,
client_organization_id,
user_status
) VALUES (
'admin_mdd',
'HASH_ADMIN_MDD',
'Municipal System Administrator',
'[admin@mdd.gob.pe](mailto:admin@mdd.gob.pe)',
'ORG_ADMIN',
(SELECT client_organization_id FROM client_organization WHERE tax_identifier = '20555555551'),
'ACTIVE'
);

INSERT INTO system_user (
username,
password_hash,
full_name,
email,
role_code,
client_organization_id,
user_status
) VALUES (
'admin_atc',
'HASH_ADMIN_ATC',
'Andean Tech Administrator',
'[admin@andeantech.com](mailto:admin@andeantech.com)',
'ORG_ADMIN',
(SELECT client_organization_id FROM client_organization WHERE tax_identifier = '20666666661'),
'ACTIVE'
);

COMMIT;
