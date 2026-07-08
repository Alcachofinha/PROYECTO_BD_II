import oracledb from "oracledb";

export interface ScopedProcess {
    ELECTION_PROCESS_ID: number;
    PROCESS_CODE: string;
    STATUS: string;
}

/**
 * Busca un election_process por process_code. Si organizationId es null (PLATFORM_ADMIN)
 * no filtra por organización; si tiene valor, exige que el proceso pertenezca a esa
 * client_organization_id (via election_request), devolviendo null si no coincide.
 */
export async function findProcessScopedToOrg(
    connection: oracledb.Connection,
    processCode: string,
    organizationId: number | null
): Promise<ScopedProcess | null> {
    const filter = organizationId !== null ? "AND er.client_organization_id = :organizationId" : "";

    const result = await connection.execute<ScopedProcess>(
        `SELECT ep.election_process_id, ep.process_code, ep.status
        FROM election_process ep
        JOIN election_request er ON er.election_request_id = ep.election_request_id
        WHERE ep.process_code = :processCode
        ${filter}`,
        organizationId !== null ? { processCode, organizationId } : { processCode }
    );

    return result.rows?.[0] ?? null;
}

export const WRITABLE_PROCESS_STATUSES = ["DRAFT", "SCHEDULED"];
export const CONSOLIDATABLE_PROCESS_STATUSES = ["CLOSED"];

export function isWritableProcessStatus(status: string): boolean {
    return WRITABLE_PROCESS_STATUSES.includes(status);
}

export function isConsolidatableProcessStatus(status: string): boolean {
    return CONSOLIDATABLE_PROCESS_STATUSES.includes(status);
}
