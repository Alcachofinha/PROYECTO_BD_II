import oracledb from "oracledb";

export function generateTimestampCode(prefix: string): string {
    const now = new Date();
    const stamp = now
        .toISOString()
        .replace(/[-:T]/g, "")
        .replace(/\..+/, "") + String(now.getMilliseconds()).padStart(3, "0");

    return `${prefix}-${stamp}`;
}

export async function generateVoterCode(connection: oracledb.Connection): Promise<string> {
    const result = await connection.execute<{ NEXT_NUMBER: number }>(
        `SELECT NVL(MAX(voter_id), 0) + 1 AS next_number FROM voter`
    );

    const nextNumber = result.rows?.[0]?.NEXT_NUMBER ?? 1;
    return `VOT-${String(nextNumber).padStart(6, "0")}`;
}
