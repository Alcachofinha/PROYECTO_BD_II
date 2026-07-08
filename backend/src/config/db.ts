import oracledb from "oracledb";
import { env } from "./env";

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.autoCommit = false;
// audit_record.old_value/new_value son CLOB; sin esto oracledb los devuelve
// como streams Lob (no serializables directo a JSON) en vez de string.
oracledb.fetchAsString = [oracledb.CLOB];

let pool: oracledb.Pool | null = null;

export async function initPool(): Promise<oracledb.Pool> {
    if (pool) {
        return pool;
    }

    pool = await oracledb.createPool({
        user: env.dbUser,
        password: env.dbPassword,
        connectString: `${env.dbHost}:${env.dbPort}/${env.dbService}`,
        poolMin: 2,
        poolMax: 10,
        poolIncrement: 1,
    });

    return pool;
}

export async function closePool(): Promise<void> {
    if (pool) {
        await pool.close(5);
        pool = null;
    }
}

export async function withConnection<T>(
    handler: (connection: oracledb.Connection) => Promise<T>
): Promise<T> {
    const activePool = await initPool();
    const connection = await activePool.getConnection();

    try {
        const result = await handler(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        await connection.close();
    }
}
