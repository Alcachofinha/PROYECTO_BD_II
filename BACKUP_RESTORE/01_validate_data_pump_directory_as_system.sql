-- File: BACKUP_RESTORE/01_validate_data_pump_directory_as_system.sql
-- Validates Oracle Data Pump directory
-- Run connected as SYSTEM

SET LINESIZE 200;
SET PAGESIZE 100;

PROMPT Available Data Pump directories

SELECT
    directory_name,
    directory_path
FROM dba_directories
WHERE directory_name = 'DATA_PUMP_DIR'
ORDER BY directory_name;

PROMPT Granting Data Pump directory permissions to BD_VOTING

GRANT READ, WRITE ON DIRECTORY DATA_PUMP_DIR TO bd_voting;

PROMPT Directory permissions granted