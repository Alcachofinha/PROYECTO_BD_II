/**
 * Bootstrap idempotente que NO toca los scripts de DML/:
 * 1) Reemplaza los password_hash de placeholder (ej. 'HASH_ADMIN_UNMSM') de los
 *    system_user semilla por hashes bcrypt reales, con contraseña demo "change_me".
 * 2) Crea la cuenta PLATFORM_ADMIN (role_code nuevo, client_organization_id NULL)
 *    si todavía no existe, usando las credenciales del .env.
 */
import { initPool, withConnection, closePool } from "../config/db";
import { env } from "../config/env";
import { hashPassword } from "../utils/password";

const DEMO_PASSWORD = "change_me";

async function run() {
    await initPool();

    await withConnection(async (connection) => {
        const demoHash = await hashPassword(DEMO_PASSWORD);

        const seedUsersResult = await connection.execute<{ USERNAME: string; PASSWORD_HASH: string }>(
            `SELECT username, password_hash FROM system_user WHERE password_hash NOT LIKE '$2%'`
        );

        for (const row of seedUsersResult.rows ?? []) {
            await connection.execute(
                `UPDATE system_user SET password_hash = :hash WHERE username = :username`,
                { hash: demoHash, username: row.USERNAME }
            );
            console.log(`Password actualizado (demo="${DEMO_PASSWORD}") para: ${row.USERNAME}`);
        }

        const existingPlatformAdmin = await connection.execute<{ SYSTEM_USER_ID: number }>(
            `SELECT system_user_id FROM system_user WHERE username = :username`,
            { username: env.platformAdminUsername }
        );

        if ((existingPlatformAdmin.rows ?? []).length > 0) {
            console.log(`La cuenta PLATFORM_ADMIN "${env.platformAdminUsername}" ya existe, no se crea de nuevo.`);
            return;
        }

        const platformAdminHash = await hashPassword(env.platformAdminPassword);

        // system_user_id se deja NULL a propósito: el trigger trg_system_user_bi
        // (DDL/02_create_sequences_triggers.sql) lo completa con seq_system_user.NEXTVAL.
        // Fijarlo a mano aquí desincroniza la secuencia con futuros INSERT.
        await connection.execute(
            `INSERT INTO system_user (
                username,
                password_hash,
                full_name,
                email,
                role_code,
                client_organization_id,
                user_status
            ) VALUES (
                :username,
                :passwordHash,
                :fullName,
                :email,
                'PLATFORM_ADMIN',
                NULL,
                'ACTIVE'
            )`,
            {
                username: env.platformAdminUsername,
                passwordHash: platformAdminHash,
                fullName: "Administrador de Plataforma",
                email: env.platformAdminEmail,
            }
        );

        console.log(`Cuenta PLATFORM_ADMIN creada: ${env.platformAdminUsername}`);
    });

    await closePool();
}

run()
    .then(() => {
        console.log("Seed de autenticación completado.");
        process.exit(0);
    })
    .catch((error) => {
        console.error("Error ejecutando el seed:", error);
        process.exit(1);
    });
