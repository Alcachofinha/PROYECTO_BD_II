-- File: VALIDATION/05_validate_data_quality.sql
-- Validates data quality and business consistency
-- Run connected as BD_VOTING

PROMPT Row counts by table

SELECT 'currency' AS table_name, COUNT(*) AS total FROM currency
UNION ALL
SELECT 'election_type', COUNT(*) FROM election_type
UNION ALL
SELECT 'client_organization', COUNT(*) FROM client_organization
UNION ALL
SELECT 'election_request', COUNT(*) FROM election_request
UNION ALL
SELECT 'election_process', COUNT(*) FROM election_process
UNION ALL
SELECT 'candidate', COUNT(*) FROM candidate
UNION ALL
SELECT 'voting_option', COUNT(*) FROM voting_option
UNION ALL
SELECT 'voter_roll', COUNT(*) FROM voter_roll
UNION ALL
SELECT 'voter', COUNT(*) FROM voter
UNION ALL
SELECT 'system_user', COUNT(*) FROM system_user
UNION ALL
SELECT 'electronic_vote', COUNT(*) FROM electronic_vote
UNION ALL
SELECT 'election_result', COUNT(*) FROM election_result
UNION ALL
SELECT 'service_fee', COUNT(*) FROM service_fee
UNION ALL
SELECT 'audit_record', COUNT(*) FROM audit_record;

PROMPT Duplicate vote validation

SELECT
    election_process_id,
    voter_id,
    COUNT(*) AS total_votes
FROM electronic_vote
GROUP BY election_process_id, voter_id
HAVING COUNT(*) > 1;

PROMPT Votes without candidate or option

SELECT
    electronic_vote_id,
    election_process_id,
    voter_id,
    candidate_id,
    voting_option_id
FROM electronic_vote
WHERE candidate_id IS NULL
  AND voting_option_id IS NULL;

PROMPT Voters marked VOTED without vote

SELECT
    v.voter_id,
    v.voter_code,
    v.vote_status
FROM voter v
WHERE v.vote_status = 'VOTED'
  AND NOT EXISTS (
        SELECT 1
        FROM electronic_vote ev
        WHERE ev.voter_id = v.voter_id
          AND ev.vote_status = 'VALID'
  );

PROMPT Votes from unauthorized voters

SELECT
    ev.electronic_vote_id,
    v.voter_code,
    v.is_authorized,
    ev.vote_status
FROM electronic_vote ev
JOIN voter v
    ON v.voter_id = ev.voter_id
WHERE v.is_authorized <> 'Y'
  AND ev.vote_status = 'VALID';

PROMPT Result totals by process

SELECT
    ep.process_code,
    COUNT(ev.electronic_vote_id) AS valid_votes
FROM election_process ep
LEFT JOIN electronic_vote ev
    ON ev.election_process_id = ep.election_process_id
   AND ev.vote_status = 'VALID'
GROUP BY ep.process_code
ORDER BY ep.process_code;