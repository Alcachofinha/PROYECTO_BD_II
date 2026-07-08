-- Runs PL/SQL package scripts

@@01_pkg_vote_processing_spec.sql
@@02_pkg_vote_processing_body.sql

SHOW ERRORS PACKAGE pkg_vote_processing;
SHOW ERRORS PACKAGE BODY pkg_vote_processing;

SELECT object_name, object_type, status
FROM user_objects
WHERE object_name = 'PKG_VOTE_PROCESSING'
ORDER BY object_type;
