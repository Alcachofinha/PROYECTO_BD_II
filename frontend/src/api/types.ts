export type RoleCode = "ORG_ADMIN" | "AUDITOR" | "PLATFORM_ADMIN";

export interface AuthUser {
    fullName: string;
    email: string;
    username: string;
    roleCode: RoleCode;
    clientOrganizationId: number | null;
}

export interface ElectionProcessSummary {
    PROCESS_CODE: string;
    PROCESS_NAME: string;
    STATUS: string;
    START_TIMESTAMP: string;
    END_TIMESTAMP: string;
    ORGANIZATION_NAME?: string;
    TOTAL_VOTES?: number;
}

export interface AlternativeOption {
    ALTERNATIVE_TYPE: "CANDIDATE" | "OPTION";
    ALTERNATIVE_CODE: string;
    ALTERNATIVE_NAME: string;
}

export interface ProcessDetail {
    PROCESS_CODE: string;
    PROCESS_NAME: string;
    STATUS: string;
    START_TIMESTAMP: string;
    END_TIMESTAMP: string;
    SOCIAL_IMPACT_STATEMENT: string | null;
}

export interface VoteReceipt {
    VOTE_RECEIPT_CODE: string;
    VOTE_TIMESTAMP: string;
}

export interface VerifyResult {
    status: "NOT_FOUND" | "NOT_AUTHORIZED" | "VOTED" | "PENDING";
    title: string;
    message: string;
    PROCESS_NAME?: string;
    DOCUMENT_TYPE?: string;
    DOCUMENT_NUMBER?: string;
}

export interface ElectionResultRow {
    ALTERNATIVE_NAME: string;
    TOTAL_VOTES: number;
    VOTE_PERCENTAGE: number;
    RESULT_RANK: number;
    IS_WINNER: "Y" | "N";
}

export interface ElectionType {
    ELECTION_TYPE_ID: number;
    TYPE_CODE: string;
    TYPE_NAME: string;
    VOTING_MODALITY: string;
    MAX_CHOICES_PER_VOTE: number;
    ALLOW_BLANK_VOTE: "Y" | "N";
}

export interface ElectionRequest {
    REQUEST_CODE: string;
    REQUEST_TITLE: string;
    STATUS: string;
    REQUESTED_START_DATE: string;
    REQUESTED_END_DATE: string;
    ESTIMATED_VOTER_COUNT: number | null;
    REQUESTED_AT: string;
    TYPE_NAME: string;
    ORGANIZATION_NAME?: string;
}

export interface VoterRow {
    VOTER_CODE: string;
    DOCUMENT_TYPE: string;
    DOCUMENT_NUMBER: string;
    FULL_NAME: string;
    EMAIL: string | null;
    IS_AUTHORIZED: "Y" | "N";
    VOTE_STATUS: string;
    ACCESS_TOKEN: string;
}

export interface IssuedVoterToken {
    documentNumber: string;
    voterCode: string;
    accessToken: string;
}

export interface OrganizationRow {
    CLIENT_ORGANIZATION_ID: number;
    LEGAL_NAME: string;
    TRADE_NAME: string | null;
    TAX_IDENTIFIER: string;
    ORGANIZATION_TYPE: string;
    COUNTRY_CODE: string;
    CONTACT_EMAIL: string | null;
    STATUS: "ACTIVE" | "INACTIVE" | "SUSPENDED";
}

export interface AuditRow {
    AUDIT_RECORD_ID: number;
    AFFECTED_TABLE_NAME: string;
    AFFECTED_RECORD_ID: string;
    OPERATION_TYPE: string;
    OPERATION_TIMESTAMP: string;
    OLD_VALUE: string | null;
    NEW_VALUE: string | null;
    USERNAME: string | null;
}
