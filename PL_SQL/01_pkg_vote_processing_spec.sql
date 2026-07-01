-- Declares the voting process package

CREATE OR REPLACE PACKAGE pkg_vote_processing AS

    FUNCTION is_voter_authorized (
        p_process_code IN VARCHAR2,
        p_voter_code   IN VARCHAR2
    ) RETURN CHAR;

    FUNCTION has_voter_already_voted (
        p_process_code IN VARCHAR2,
        p_voter_code   IN VARCHAR2
    ) RETURN CHAR;

    PROCEDURE cast_electronic_vote (
        p_process_code   IN VARCHAR2,
        p_voter_code     IN VARCHAR2,
        p_candidate_code IN VARCHAR2 DEFAULT NULL,
        p_option_code    IN VARCHAR2 DEFAULT NULL
    );

    PROCEDURE consolidate_election_results (
        p_process_code IN VARCHAR2
    );

END pkg_vote_processing;
/