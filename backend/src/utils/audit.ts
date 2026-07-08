import oracledb from "oracledb";

interface AuditEntry {
    systemUserId: number | null;
    electionProcessId: number | null;
    affectedTableName: string;
    affectedRecordId: string;
    operationType: string;
    oldValue?: string | null;
    newValue?: string | null;
    clientIp?: string | null;
}

export async function insertAuditRecord(
    connection: oracledb.Connection,
    entry: AuditEntry
): Promise<void> {
    await connection.execute(
        `INSERT INTO audit_record (
            system_user_id,
            election_process_id,
            affected_table_name,
            affected_record_id,
            operation_type,
            operation_timestamp,
            old_value,
            new_value,
            client_ip
        ) VALUES (
            :systemUserId,
            :electionProcessId,
            :affectedTableName,
            :affectedRecordId,
            :operationType,
            SYSTIMESTAMP,
            :oldValue,
            :newValue,
            :clientIp
        )`,
        {
            systemUserId: entry.systemUserId,
            electionProcessId: entry.electionProcessId,
            affectedTableName: entry.affectedTableName,
            affectedRecordId: entry.affectedRecordId,
            operationType: entry.operationType,
            oldValue: entry.oldValue ?? null,
            newValue: entry.newValue ?? null,
            clientIp: entry.clientIp ?? null,
        }
    );
}
