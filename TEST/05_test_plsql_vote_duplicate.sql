BEGIN
pkg_vote_processing.cast_electronic_vote(
p_process_code   => 'PROC-UNMSM-RECTOR-2026',
p_voter_code     => 'VOT-UNMSM-001',
p_candidate_code => 'CAND-UNMSM-001',
p_option_code    => NULL
);
END;
/