export type RoleCode = "ORG_ADMIN" | "AUDITOR" | "PLATFORM_ADMIN";

export interface AuthTokenPayload {
    systemUserId: number;
    username: string;
    roleCode: RoleCode;
    clientOrganizationId: number | null;
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthTokenPayload;
        }
    }
}
