-- File: dml/02_insert_clients_requests_processes.sql
-- Inserts organizations, requests and election processes

INSERT INTO client_organization (
legal_name,
trade_name,
tax_identifier,
organization_type,
country_code,
contact_email,
status,
sdg_alignment_code,
social_responsibility_goal
) VALUES (
'Universidad Nacional Mayor de San Marcos',
'UNMSM',
'20148092282',
'UNIVERSITY',
'PE',
'[contacto@unmsm.edu.pe](mailto:contacto@unmsm.edu.pe)',
'ACTIVE',
'SDG16',
'Promote transparent, inclusive and paperless university elections.'
);

INSERT INTO client_organization (
legal_name,
trade_name,
tax_identifier,
organization_type,
country_code,
contact_email,
status,
sdg_alignment_code,
social_responsibility_goal
) VALUES (
'Municipalidad Distrital Digital',
'MDD',
'20555555551',
'PUBLIC_ENTITY',
'PE',
'[contacto@mdd.gob.pe](mailto:contacto@mdd.gob.pe)',
'ACTIVE',
'SDG16',
'Support citizen participation through secure digital consultation.'
);

INSERT INTO client_organization (
legal_name,
trade_name,
tax_identifier,
organization_type,
country_code,
contact_email,
status,
sdg_alignment_code,
social_responsibility_goal
) VALUES (
'Andean Tech Corporation',
'ATC',
'20666666661',
'PRIVATE_COMPANY',
'PE',
'[contact@andeantech.com](mailto:contact@andeantech.com)',
'ACTIVE',
'SDG12',
'Reduce paper consumption in internal corporate elections.'
);

INSERT INTO election_request (
client_organization_id,
requested_election_type_id,
request_code,
request_title,
requested_start_date,
requested_end_date,
estimated_voter_count,
status,
requested_at
) VALUES (
(SELECT client_organization_id FROM client_organization WHERE tax_identifier = '20148092282'),
(SELECT election_type_id FROM election_type WHERE type_code = 'UNIVERSITY_RECTOR'),
'REQ-UNMSM-001',
'UNMSM Rector Election Request 2026',
DATE '2026-06-01',
DATE '2026-06-02',
5000,
'APPROVED',
SYSTIMESTAMP
);

INSERT INTO election_request (
client_organization_id,
requested_election_type_id,
request_code,
request_title,
requested_start_date,
requested_end_date,
estimated_voter_count,
status,
requested_at
) VALUES (
(SELECT client_organization_id FROM client_organization WHERE tax_identifier = '20555555551'),
(SELECT election_type_id FROM election_type WHERE type_code = 'INSTITUTIONAL_CONSULT'),
'REQ-MDD-001',
'Municipal Citizen Consultation Request 2026',
DATE '2026-07-10',
DATE '2026-07-10',
12000,
'APPROVED',
SYSTIMESTAMP
);

INSERT INTO election_request (
client_organization_id,
requested_election_type_id,
request_code,
request_title,
requested_start_date,
requested_end_date,
estimated_voter_count,
status,
requested_at
) VALUES (
(SELECT client_organization_id FROM client_organization WHERE tax_identifier = '20666666661'),
(SELECT election_type_id FROM election_type WHERE type_code = 'CORPORATE_INTERNAL'),
'REQ-ATC-001',
'Andean Tech Committee Election Request 2026',
DATE '2026-08-05',
DATE '2026-08-05',
800,
'APPROVED',
SYSTIMESTAMP
);

INSERT INTO election_process (
election_request_id,
election_type_id,
process_code,
process_name,
start_timestamp,
end_timestamp,
status,
social_impact_statement,
paper_saving_estimate
) VALUES (
(SELECT election_request_id FROM election_request WHERE request_code = 'REQ-UNMSM-001'),
(SELECT election_type_id FROM election_type WHERE type_code = 'UNIVERSITY_RECTOR'),
'PROC-UNMSM-RECTOR-2026',
'UNMSM Rector Election 2026',
TO_TIMESTAMP('2026-06-01 08:00:00', 'YYYY-MM-DD HH24:MI:SS'),
TO_TIMESTAMP('2026-06-02 18:00:00', 'YYYY-MM-DD HH24:MI:SS'),
'CLOSED',
'Digital voting process to promote transparency and reduce paper usage.',
2500
);

INSERT INTO election_process (
election_request_id,
election_type_id,
process_code,
process_name,
start_timestamp,
end_timestamp,
status,
social_impact_statement,
paper_saving_estimate
) VALUES (
(SELECT election_request_id FROM election_request WHERE request_code = 'REQ-MDD-001'),
(SELECT election_type_id FROM election_type WHERE type_code = 'INSTITUTIONAL_CONSULT'),
'PROC-MDD-CONSULT-2026',
'Municipal Citizen Consultation 2026',
TO_TIMESTAMP('2026-07-10 08:00:00', 'YYYY-MM-DD HH24:MI:SS'),
TO_TIMESTAMP('2026-07-10 20:00:00', 'YYYY-MM-DD HH24:MI:SS'),
'CLOSED',
'Citizen consultation using electronic voting channels.',
7600
);

INSERT INTO election_process (
election_request_id,
election_type_id,
process_code,
process_name,
start_timestamp,
end_timestamp,
status,
social_impact_statement,
paper_saving_estimate
) VALUES (
(SELECT election_request_id FROM election_request WHERE request_code = 'REQ-ATC-001'),
(SELECT election_type_id FROM election_type WHERE type_code = 'CORPORATE_INTERNAL'),
'PROC-ATC-COMMITTEE-2026',
'Andean Tech Committee Election 2026',
TO_TIMESTAMP('2026-08-05 09:00:00', 'YYYY-MM-DD HH24:MI:SS'),
TO_TIMESTAMP('2026-08-05 17:00:00', 'YYYY-MM-DD HH24:MI:SS'),
'CLOSED',
'Internal digital election to reduce paper and improve participation.',
400
);

COMMIT;
