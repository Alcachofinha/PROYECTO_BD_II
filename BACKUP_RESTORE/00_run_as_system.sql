-- File: BACKUP_RESTORE/00_run_as_system.sql
-- Validates Data Pump directory and grants permissions
-- Run connected as SYSTEM

SET LINESIZE 200;
SET PAGESIZE 100;

PROMPT Validating Data Pump directory
@01_validate_data_pump_directory_as_system.sql

PROMPT Backup and restore prerequisites validated