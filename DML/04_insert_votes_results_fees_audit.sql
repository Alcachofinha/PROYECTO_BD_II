-- File: dml/04_insert_votes_results_fees_audit.sql
-- Inserts votes, results, fees and audit records

-- Electronic votes

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-UNMSM-001'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-UNMSM-001'),
NULL,
SYSTIMESTAMP,
'HASH-UNMSM-VOTE-001',
'RCPT-UNMSM-001',
'VALID'
);

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-UNMSM-002'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-UNMSM-002'),
NULL,
SYSTIMESTAMP,
'HASH-UNMSM-VOTE-002',
'RCPT-UNMSM-002',
'VALID'
);

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-UNMSM-003'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-UNMSM-001'),
NULL,
SYSTIMESTAMP,
'HASH-UNMSM-VOTE-003',
'RCPT-UNMSM-003',
'VALID'
);

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-UNMSM-004'),
NULL,
(SELECT voting_option_id FROM voting_option WHERE option_code = 'BLANK-UNMSM'),
SYSTIMESTAMP,
'HASH-UNMSM-VOTE-004',
'RCPT-UNMSM-004',
'VALID'
);

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-MDD-001'),
NULL,
(SELECT voting_option_id FROM voting_option WHERE option_code = 'OPT-MDD-YES'),
SYSTIMESTAMP,
'HASH-MDD-VOTE-001',
'RCPT-MDD-001',
'VALID'
);

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-MDD-002'),
NULL,
(SELECT voting_option_id FROM voting_option WHERE option_code = 'OPT-MDD-YES'),
SYSTIMESTAMP,
'HASH-MDD-VOTE-002',
'RCPT-MDD-002',
'VALID'
);

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-MDD-003'),
NULL,
(SELECT voting_option_id FROM voting_option WHERE option_code = 'OPT-MDD-NO'),
SYSTIMESTAMP,
'HASH-MDD-VOTE-003',
'RCPT-MDD-003',
'VALID'
);

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-ATC-001'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-ATC-001'),
NULL,
SYSTIMESTAMP,
'HASH-ATC-VOTE-001',
'RCPT-ATC-001',
'VALID'
);

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-ATC-002'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-ATC-002'),
NULL,
SYSTIMESTAMP,
'HASH-ATC-VOTE-002',
'RCPT-ATC-002',
'VALID'
);

INSERT INTO electronic_vote (
election_process_id,
voter_id,
candidate_id,
voting_option_id,
vote_timestamp,
vote_hash,
vote_receipt_code,
vote_status
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
(SELECT voter_id FROM voter WHERE voter_code = 'VOT-ATC-003'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-ATC-001'),
NULL,
SYSTIMESTAMP,
'HASH-ATC-VOTE-003',
'RCPT-ATC-003',
'VALID'
);

-- Mark voters as voted

UPDATE voter
SET vote_status = 'VOTED'
WHERE voter_code IN (
'VOT-UNMSM-001',
'VOT-UNMSM-002',
'VOT-UNMSM-003',
'VOT-UNMSM-004',
'VOT-MDD-001',
'VOT-MDD-002',
'VOT-MDD-003',
'VOT-ATC-001',
'VOT-ATC-002',
'VOT-ATC-003'
);

-- Election results

INSERT INTO election_result (
election_process_id,
candidate_id,
voting_option_id,
total_votes,
vote_percentage,
result_rank,
is_winner,
consolidation_timestamp,
published_timestamp
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-UNMSM-001'),
NULL,
2,
50,
1,
'Y',
SYSTIMESTAMP,
SYSTIMESTAMP
);

INSERT INTO election_result (
election_process_id,
candidate_id,
voting_option_id,
total_votes,
vote_percentage,
result_rank,
is_winner,
consolidation_timestamp,
published_timestamp
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-UNMSM-002'),
NULL,
1,
25,
2,
'N',
SYSTIMESTAMP,
SYSTIMESTAMP
);

INSERT INTO election_result (
election_process_id,
candidate_id,
voting_option_id,
total_votes,
vote_percentage,
result_rank,
is_winner,
consolidation_timestamp,
published_timestamp
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
NULL,
(SELECT voting_option_id FROM voting_option WHERE option_code = 'BLANK-UNMSM'),
1,
25,
2,
'N',
SYSTIMESTAMP,
SYSTIMESTAMP
);

INSERT INTO election_result (
election_process_id,
candidate_id,
voting_option_id,
total_votes,
vote_percentage,
result_rank,
is_winner,
consolidation_timestamp,
published_timestamp
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
NULL,
(SELECT voting_option_id FROM voting_option WHERE option_code = 'OPT-MDD-YES'),
2,
66.667,
1,
'Y',
SYSTIMESTAMP,
SYSTIMESTAMP
);

INSERT INTO election_result (
election_process_id,
candidate_id,
voting_option_id,
total_votes,
vote_percentage,
result_rank,
is_winner,
consolidation_timestamp,
published_timestamp
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
NULL,
(SELECT voting_option_id FROM voting_option WHERE option_code = 'OPT-MDD-NO'),
1,
33.333,
2,
'N',
SYSTIMESTAMP,
SYSTIMESTAMP
);

INSERT INTO election_result (
election_process_id,
candidate_id,
voting_option_id,
total_votes,
vote_percentage,
result_rank,
is_winner,
consolidation_timestamp,
published_timestamp
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-ATC-001'),
NULL,
2,
66.667,
1,
'Y',
SYSTIMESTAMP,
SYSTIMESTAMP
);

INSERT INTO election_result (
election_process_id,
candidate_id,
voting_option_id,
total_votes,
vote_percentage,
result_rank,
is_winner,
consolidation_timestamp,
published_timestamp
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
(SELECT candidate_id FROM candidate WHERE candidate_code = 'CAND-ATC-002'),
NULL,
1,
33.333,
2,
'N',
SYSTIMESTAMP,
SYSTIMESTAMP
);

-- Service fees

INSERT INTO service_fee (
election_process_id,
currency_id,
fee_code,
base_amount,
voter_unit_amount,
total_amount,
tax_amount,
fee_status,
issued_at,
due_date
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
(SELECT currency_id FROM currency WHERE currency_code = 'PEN'),
'FEE-UNMSM-001',
2500,
0.50,
5000,
900,
'ISSUED',
SYSTIMESTAMP,
DATE '2026-06-15'
);

INSERT INTO service_fee (
election_process_id,
currency_id,
fee_code,
base_amount,
voter_unit_amount,
total_amount,
tax_amount,
fee_status,
issued_at,
due_date
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
(SELECT currency_id FROM currency WHERE currency_code = 'USD'),
'FEE-MDD-001',
4000,
0.30,
7600,
1368,
'ISSUED',
SYSTIMESTAMP,
DATE '2026-07-25'
);

INSERT INTO service_fee (
election_process_id,
currency_id,
fee_code,
base_amount,
voter_unit_amount,
total_amount,
tax_amount,
fee_status,
issued_at,
due_date
) VALUES (
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
(SELECT currency_id FROM currency WHERE currency_code = 'EUR'),
'FEE-ATC-001',
1200,
0.25,
1400,
252,
'ISSUED',
SYSTIMESTAMP,
DATE '2026-08-20'
);

-- Audit records

INSERT INTO audit_record (
system_user_id,
election_process_id,
affected_table_name,
affected_record_id,
operation_type,
operation_timestamp,
old_value,
new_value,
client_ip
) VALUES (
(SELECT system_user_id FROM system_user WHERE username = 'admin_unmsm'),
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
'election_process',
'PROC-UNMSM-RECTOR-2026',
'INSERT',
SYSTIMESTAMP,
NULL,
'Election process created for UNMSM.',
'127.0.0.1'
);

INSERT INTO audit_record (
system_user_id,
election_process_id,
affected_table_name,
affected_record_id,
operation_type,
operation_timestamp,
old_value,
new_value,
client_ip
) VALUES (
(SELECT system_user_id FROM system_user WHERE username = 'auditor_unmsm'),
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-UNMSM-RECTOR-2026'),
'election_result',
'PROC-UNMSM-RECTOR-2026',
'CONSOLIDATE',
SYSTIMESTAMP,
NULL,
'UNMSM election results consolidated.',
'127.0.0.1'
);

INSERT INTO audit_record (
system_user_id,
election_process_id,
affected_table_name,
affected_record_id,
operation_type,
operation_timestamp,
old_value,
new_value,
client_ip
) VALUES (
(SELECT system_user_id FROM system_user WHERE username = 'admin_mdd'),
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-MDD-CONSULT-2026'),
'election_result',
'PROC-MDD-CONSULT-2026',
'CONSOLIDATE',
SYSTIMESTAMP,
NULL,
'Municipal consultation results consolidated.',
'127.0.0.1'
);

INSERT INTO audit_record (
system_user_id,
election_process_id,
affected_table_name,
affected_record_id,
operation_type,
operation_timestamp,
old_value,
new_value,
client_ip
) VALUES (
(SELECT system_user_id FROM system_user WHERE username = 'admin_atc'),
(SELECT election_process_id FROM election_process WHERE process_code = 'PROC-ATC-COMMITTEE-2026'),
'election_result',
'PROC-ATC-COMMITTEE-2026',
'CONSOLIDATE',
SYSTIMESTAMP,
NULL,
'Corporate election results consolidated.',
'127.0.0.1'
);

COMMIT;
