-- File: CONCURRENCY/02_session_2_try_locked_vote.sql
-- Session 2: tries to vote using a locked voter
-- Run connected as VOTING_OPERATOR or BD_VOTING

SET SERVEROUTPUT ON;

PROMPT Session 2 trying to cast vote for locked voter VOT-ATC-004

BEGIN
    bd_voting.pkg_vote_processing.cast_electronic_vote(
        p_process_code   => 'PROC-ATC-COMMITTEE-2026',
        p_voter_code     => 'VOT-ATC-004',
        p_candidate_code => 'CAND-ATC-002',
        p_option_code    => NULL
    );
END;
/

PROMPT If the lock is active, this script should raise ORA-20008.