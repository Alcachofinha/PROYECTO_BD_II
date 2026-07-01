-- File: ADMIN/01_create_bd_voting_user.sql
-- Creates the Oracle user and schema for the project
-- Execute this script connected as SYSTEM only if BD_VOTING does not exist
-- Replace change_me before running this script

CREATE USER bd_voting IDENTIFIED BY change_me
DEFAULT TABLESPACE users
TEMPORARY TABLESPACE temp
QUOTA UNLIMITED ON users;

GRANT CREATE SESSION TO bd_voting;
GRANT CREATE TABLE TO bd_voting;
GRANT CREATE VIEW TO bd_voting;
GRANT CREATE SEQUENCE TO bd_voting;
GRANT CREATE TRIGGER TO bd_voting;
GRANT CREATE PROCEDURE TO bd_voting;