-- File: plsql/02_pkg_vote_processing_body.sql
-- Implements the voting process package

CREATE OR REPLACE PACKAGE BODY pkg_vote_processing AS

FUNCTION is_voter_authorized (
    p_process_code IN VARCHAR2,
    p_voter_code   IN VARCHAR2
) RETURN CHAR
IS
    v_count NUMBER;
BEGIN
    SELECT COUNT(*)
    INTO v_count
    FROM election_process ep
    JOIN voter_roll vr
        ON vr.election_process_id = ep.election_process_id
    JOIN voter v
        ON v.voter_roll_id = vr.voter_roll_id
    WHERE ep.process_code = p_process_code
      AND v.voter_code = p_voter_code
      AND v.is_authorized = 'Y';

    IF v_count > 0 THEN
        RETURN 'Y';
    ELSE
        RETURN 'N';
    END IF;
END is_voter_authorized;


FUNCTION has_voter_already_voted (
    p_process_code IN VARCHAR2,
    p_voter_code   IN VARCHAR2
) RETURN CHAR
IS
    v_count NUMBER;
BEGIN
    SELECT COUNT(*)
    INTO v_count
    FROM election_process ep
    JOIN electronic_vote ev
        ON ev.election_process_id = ep.election_process_id
    JOIN voter v
        ON v.voter_id = ev.voter_id
    WHERE ep.process_code = p_process_code
      AND v.voter_code = p_voter_code
      AND ev.vote_status = 'VALID';

    IF v_count > 0 THEN
        RETURN 'Y';
    ELSE
        RETURN 'N';
    END IF;
END has_voter_already_voted;


PROCEDURE cast_electronic_vote (
    p_process_code   IN VARCHAR2,
    p_voter_code     IN VARCHAR2,
    p_candidate_code IN VARCHAR2 DEFAULT NULL,
    p_option_code    IN VARCHAR2 DEFAULT NULL
)
IS
    v_process_id       election_process.election_process_id%TYPE;
    v_voter_id         voter.voter_id%TYPE;
    v_candidate_id     candidate.candidate_id%TYPE;
    v_voting_option_id voting_option.voting_option_id%TYPE;
    v_vote_hash        electronic_vote.vote_hash%TYPE;
    v_receipt_code     electronic_vote.vote_receipt_code%TYPE;
    v_electronic_vote_id electronic_vote.electronic_vote_id%TYPE;
    v_old_vote_status    voter.vote_status%TYPE;

    e_resource_busy EXCEPTION;
    PRAGMA EXCEPTION_INIT(e_resource_busy, -54);
BEGIN
    IF p_candidate_code IS NULL AND p_option_code IS NULL THEN
        RAISE_APPLICATION_ERROR(
            -20001,
            'The vote must reference a candidate or a voting option.'
        );
    END IF;

    IF is_voter_authorized(p_process_code, p_voter_code) = 'N' THEN
        RAISE_APPLICATION_ERROR(
            -20002,
            'The voter is not authorized for this election process.'
        );
    END IF;

    IF has_voter_already_voted(p_process_code, p_voter_code) = 'Y' THEN
        RAISE_APPLICATION_ERROR(
            -20003,
            'The voter has already voted in this election process.'
        );
    END IF;

    SELECT election_process_id
    INTO v_process_id
    FROM election_process
    WHERE process_code = p_process_code;

    SELECT
        v.voter_id,
        v.vote_status
    INTO
        v_voter_id,
        v_old_vote_status
    FROM voter v
    JOIN voter_roll vr
        ON vr.voter_roll_id = v.voter_roll_id
    WHERE vr.election_process_id = v_process_id
    AND v.voter_code = p_voter_code
    FOR UPDATE OF v.vote_status NOWAIT;

    IF p_candidate_code IS NOT NULL THEN
        SELECT candidate_id
        INTO v_candidate_id
        FROM candidate
        WHERE election_process_id = v_process_id
          AND candidate_code = p_candidate_code;
    ELSE
        v_candidate_id := NULL;
    END IF;

    IF p_option_code IS NOT NULL THEN
        SELECT voting_option_id
        INTO v_voting_option_id
        FROM voting_option
        WHERE election_process_id = v_process_id
          AND option_code = p_option_code;
    ELSE
        v_voting_option_id := NULL;
    END IF;

    v_vote_hash :=
    'HASH-' ||
    p_process_code || '-' ||
    p_voter_code || '-' ||
    TO_CHAR(SYSTIMESTAMP, 'YYYYMMDDHH24MISSFF6');

    v_receipt_code :=
        'RCPT-' ||
        TO_CHAR(SYSTIMESTAMP, 'YYYYMMDDHH24MISSFF3') ||
        '-' ||
        p_voter_code;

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
        v_process_id,
        v_voter_id,
        v_candidate_id,
        v_voting_option_id,
        SYSTIMESTAMP,
        v_vote_hash,
        v_receipt_code,
        'VALID'
    )
    RETURNING electronic_vote_id INTO v_electronic_vote_id;

    UPDATE voter
    SET vote_status = 'VOTED'
    WHERE voter_id = v_voter_id;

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
        NULL,
        v_process_id,
        'ELECTRONIC_VOTE',
        v_electronic_vote_id,
        'CAST_VOTE',
        SYSTIMESTAMP,
        'VOTER_STATUS=' || v_old_vote_status,
        'VOTE_ID=' || v_electronic_vote_id ||
            '; VOTER_CODE=' || p_voter_code ||
            '; PROCESS_CODE=' || p_process_code,
        NULL
    );

EXCEPTION
    WHEN e_resource_busy THEN
        RAISE_APPLICATION_ERROR(
            -20008,
            'The voter record is currently locked by another transaction.'
        );

    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(
            -20004,
            'Required process, voter, candidate or voting option was not found.'
        );
        
    WHEN TOO_MANY_ROWS THEN
        RAISE_APPLICATION_ERROR(
            -20005,
            'Duplicated reference data was found.'
        );
END cast_electronic_vote;


PROCEDURE consolidate_election_results (
    p_process_code IN VARCHAR2
)
IS
    v_process_id election_process.election_process_id%TYPE;
    v_total_votes NUMBER;
BEGIN
    SELECT election_process_id
    INTO v_process_id
    FROM election_process
    WHERE process_code = p_process_code;

    SELECT COUNT(*)
    INTO v_total_votes
    FROM electronic_vote
    WHERE election_process_id = v_process_id
      AND vote_status = 'VALID';

    IF v_total_votes = 0 THEN
        RAISE_APPLICATION_ERROR(
            -20006,
            'There are no valid votes to consolidate.'
        );
    END IF;

    DELETE FROM election_result
    WHERE election_process_id = v_process_id;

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
    )
    SELECT
        v_process_id,
        candidate_id,
        NULL,
        total_votes,
        ROUND((total_votes / v_total_votes) * 100, 3),
        result_rank,
        CASE WHEN result_rank = 1 THEN 'Y' ELSE 'N' END,
        SYSTIMESTAMP,
        SYSTIMESTAMP
    FROM (
        SELECT
            candidate_id,
            COUNT(*) AS total_votes,
            DENSE_RANK() OVER (ORDER BY COUNT(*) DESC) AS result_rank
        FROM electronic_vote
        WHERE election_process_id = v_process_id
          AND vote_status = 'VALID'
          AND candidate_id IS NOT NULL
        GROUP BY candidate_id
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
    )
    SELECT
        v_process_id,
        NULL,
        voting_option_id,
        total_votes,
        ROUND((total_votes / v_total_votes) * 100, 3),
        result_rank,
        CASE WHEN result_rank = 1 THEN 'Y' ELSE 'N' END,
        SYSTIMESTAMP,
        SYSTIMESTAMP
    FROM (
        SELECT
            voting_option_id,
            COUNT(*) AS total_votes,
            DENSE_RANK() OVER (ORDER BY COUNT(*) DESC) AS result_rank
        FROM electronic_vote
        WHERE election_process_id = v_process_id
          AND vote_status = 'VALID'
          AND voting_option_id IS NOT NULL
        GROUP BY voting_option_id
    );

EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(
            -20007,
            'Election process was not found.'
        );
END consolidate_election_results;

END pkg_vote_processing;
/
