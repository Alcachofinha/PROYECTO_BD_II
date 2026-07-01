-- File: CONCURRENCY/03_session_1_release_lock.sql
-- Session 1: releases the voter lock
-- Run in the same BD_VOTING session that locked the voter

ROLLBACK;

PROMPT Lock released with ROLLBACK.