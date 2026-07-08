import { Router } from "express";
import oracledb from "oracledb";
import { withConnection } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";
import { insertAuditRecord } from "../utils/audit";
import { generateTimestampCode } from "../utils/codes";
import { hashPassword } from "../utils/password";

export const platformAdminRouter = Router();

platformAdminRouter.use(requireAuth, requireRole("PLATFORM_ADMIN"));

platformAdminRouter.get("/dashboard", async (_req, res) => {
    try {
        const summary = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT
                    (SELECT COUNT(*) FROM client_organization) AS total_organizations,
                    (SELECT COUNT(*) FROM election_request WHERE status = 'PENDING') AS pending_requests,
                    (SELECT COUNT(*) FROM election_process) AS total_processes,
                    (SELECT COUNT(*) FROM electronic_vote) AS total_votes
                FROM dual`
            );
            return result.rows?.[0] ?? null;
        });

        res.json({ summary });
    } catch (error) {
        console.error("Error obteniendo dashboard de plataforma:", error);
        res.status(500).json({ error: "No se pudo obtener el resumen global." });
    }
});

// --- Organizaciones ---

platformAdminRouter.get("/organizations", async (_req, res) => {
    try {
        const rows = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT
                    client_organization_id, legal_name, trade_name, tax_identifier,
                    organization_type, country_code, contact_email, status
                FROM client_organization
                ORDER BY client_organization_id DESC`
            );
            return result.rows ?? [];
        });

        res.json({ organizations: rows });
    } catch (error) {
        console.error("Error listando organizaciones:", error);
        res.status(500).json({ error: "No se pudieron obtener las organizaciones." });
    }
});

interface CreateOrganizationBody {
    legalName?: string;
    tradeName?: string;
    taxIdentifier?: string;
    organizationType?: string;
    countryCode?: string;
    contactEmail?: string;
    adminUsername?: string;
    adminPassword?: string;
    adminFullName?: string;
    adminEmail?: string;
}

platformAdminRouter.post("/organizations", async (req, res) => {
    const {
        legalName,
        tradeName,
        taxIdentifier,
        organizationType,
        countryCode,
        contactEmail,
        adminUsername,
        adminPassword,
        adminFullName,
        adminEmail,
    } = req.body as CreateOrganizationBody;

    if (!legalName || !taxIdentifier || !organizationType) {
        res.status(400).json({ error: "Debe indicar razón social, identificador tributario y tipo de organización." });
        return;
    }

    if (!adminUsername || !adminPassword || !adminFullName || !adminEmail) {
        res.status(400).json({
            error: "Debe indicar usuario, contraseña, nombre completo y correo del primer administrador de la organización.",
        });
        return;
    }

    try {
        const result = await withConnection(async (connection) => {
            const orgResult = await connection.execute(
                `INSERT INTO client_organization (
                    legal_name, trade_name, tax_identifier, organization_type,
                    country_code, contact_email, status
                ) VALUES (
                    :legalName, :tradeName, :taxIdentifier, :organizationType,
                    :countryCode, :contactEmail, 'ACTIVE'
                )
                RETURNING client_organization_id INTO :orgId`,
                {
                    legalName,
                    tradeName: tradeName ?? null,
                    taxIdentifier,
                    organizationType,
                    countryCode: countryCode ?? "PE",
                    contactEmail: contactEmail ?? null,
                    orgId: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
                }
            );

            const organizationId = (orgResult.outBinds as { orgId: number[] }).orgId[0];
            const passwordHash = await hashPassword(adminPassword);

            await connection.execute(
                `INSERT INTO system_user (
                    username, password_hash, full_name, email, role_code, client_organization_id, user_status
                ) VALUES (
                    :username, :passwordHash, :fullName, :email, 'ORG_ADMIN', :organizationId, 'ACTIVE'
                )`,
                {
                    username: adminUsername,
                    passwordHash,
                    fullName: adminFullName,
                    email: adminEmail,
                    organizationId,
                }
            );

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: null,
                affectedTableName: "CLIENT_ORGANIZATION",
                affectedRecordId: String(organizationId),
                operationType: "CREATE_ORGANIZATION",
                newValue: `LEGAL_NAME=${legalName}; ADMIN_USERNAME=${adminUsername}`,
            });

            return organizationId;
        });

        res.status(201).json({ message: "Organización y cuenta de administrador creadas correctamente.", organizationId: result });
    } catch (error) {
        console.error("Error creando organización:", error);
        const text = String(error instanceof Error ? error.message : error).toUpperCase();
        if (text.includes("ORA-00001")) {
            res.status(409).json({ error: "Ya existe una organización o usuario con ese identificador/usuario/correo." });
            return;
        }
        res.status(500).json({ error: "No se pudo crear la organización." });
    }
});

interface UpdateOrgStatusBody {
    status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
}

platformAdminRouter.patch("/organizations/:organizationId/status", async (req, res) => {
    const organizationId = Number(req.params.organizationId);
    const { status } = req.body as UpdateOrgStatusBody;

    if (!status || !["ACTIVE", "INACTIVE", "SUSPENDED"].includes(status)) {
        res.status(400).json({ error: "Estado inválido. Debe ser ACTIVE, INACTIVE o SUSPENDED." });
        return;
    }

    try {
        await withConnection(async (connection) => {
            await connection.execute(
                `UPDATE client_organization SET status = :status WHERE client_organization_id = :organizationId`,
                { status, organizationId }
            );

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: null,
                affectedTableName: "CLIENT_ORGANIZATION",
                affectedRecordId: String(organizationId),
                operationType: "UPDATE_ORGANIZATION_STATUS",
                newValue: `STATUS=${status}`,
            });
        });

        res.json({ message: "Estado de la organización actualizado." });
    } catch (error) {
        console.error("Error actualizando estado de organización:", error);
        res.status(500).json({ error: "No se pudo actualizar el estado de la organización." });
    }
});

// --- Solicitudes de elección (aprobación de plataforma) ---

platformAdminRouter.get("/requests", async (req, res) => {
    const statusFilter = typeof req.query.status === "string" ? req.query.status : null;

    try {
        const rows = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT
                    er.request_code, er.request_title, er.status, er.requested_start_date,
                    er.requested_end_date, er.estimated_voter_count, er.requested_at,
                    NVL(co.trade_name, co.legal_name) AS organization_name,
                    et.type_name
                FROM election_request er
                JOIN client_organization co ON co.client_organization_id = er.client_organization_id
                JOIN election_type et ON et.election_type_id = er.requested_election_type_id
                WHERE (:statusFilter IS NULL OR er.status = :statusFilter)
                ORDER BY er.election_request_id DESC`,
                { statusFilter }
            );
            return result.rows ?? [];
        });

        res.json({ requests: rows });
    } catch (error) {
        console.error("Error listando solicitudes globales:", error);
        res.status(500).json({ error: "No se pudieron obtener las solicitudes." });
    }
});

platformAdminRouter.post("/requests/:requestCode/approve", async (req, res) => {
    const { requestCode } = req.params;

    try {
        const outcome = await withConnection(async (connection) => {
            const requestResult = await connection.execute<{
                ELECTION_REQUEST_ID: number;
                REQUESTED_ELECTION_TYPE_ID: number;
                REQUEST_TITLE: string;
                REQUESTED_START_DATE: Date;
                REQUESTED_END_DATE: Date;
                ESTIMATED_VOTER_COUNT: number | null;
                STATUS: string;
            }>(
                `SELECT election_request_id, requested_election_type_id, request_title,
                    requested_start_date, requested_end_date, estimated_voter_count, status
                FROM election_request
                WHERE request_code = :requestCode`,
                { requestCode }
            );

            const requestRow = requestResult.rows?.[0];

            if (!requestRow) {
                return "NOT_FOUND" as const;
            }

            if (requestRow.STATUS !== "PENDING") {
                return "NOT_PENDING" as const;
            }

            const suffix = generateTimestampCode("");
            const processCode = `PROC${suffix}`;
            const rollCode = `ROLL${suffix}`;

            const processResult = await connection.execute(
                `INSERT INTO election_process (
                    election_request_id, election_type_id, process_code, process_name,
                    start_timestamp, end_timestamp, status, social_impact_statement, paper_saving_estimate
                ) VALUES (
                    :requestId, :electionTypeId, :processCode, :processName,
                    :startTimestamp, :endTimestamp, 'DRAFT',
                    'Proceso aprobado por la plataforma a partir de una solicitud de organización.',
                    :paperSavingEstimate
                )
                RETURNING election_process_id INTO :processId`,
                {
                    requestId: requestRow.ELECTION_REQUEST_ID,
                    electionTypeId: requestRow.REQUESTED_ELECTION_TYPE_ID,
                    processCode,
                    processName: requestRow.REQUEST_TITLE,
                    startTimestamp: requestRow.REQUESTED_START_DATE,
                    endTimestamp: requestRow.REQUESTED_END_DATE,
                    paperSavingEstimate: requestRow.ESTIMATED_VOTER_COUNT,
                    processId: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
                }
            );

            const processId = (processResult.outBinds as { processId: number[] }).processId[0];

            await connection.execute(
                `INSERT INTO voter_roll (
                    election_process_id, roll_code, roll_name, authorized_voter_count, status
                ) VALUES (
                    :processId, :rollCode, :rollName, :authorizedVoterCount, 'OPEN'
                )`,
                {
                    processId,
                    rollCode,
                    rollName: `Padrón principal - ${requestRow.REQUEST_TITLE}`,
                    authorizedVoterCount: requestRow.ESTIMATED_VOTER_COUNT,
                }
            );

            await connection.execute(
                `UPDATE election_request SET status = 'APPROVED' WHERE request_code = :requestCode`,
                { requestCode }
            );

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: processId,
                affectedTableName: "ELECTION_REQUEST",
                affectedRecordId: requestCode,
                operationType: "APPROVE_REQUEST",
                newValue: `PROCESS_CODE=${processCode}`,
            });

            return { processCode };
        });

        if (outcome === "NOT_FOUND") {
            res.status(404).json({ error: "Solicitud no encontrada." });
            return;
        }
        if (outcome === "NOT_PENDING") {
            res.status(409).json({ error: "La solicitud ya fue procesada anteriormente." });
            return;
        }

        res.json({ message: "Solicitud aprobada. Proceso electoral creado.", processCode: outcome.processCode });
    } catch (error) {
        console.error("Error aprobando solicitud:", error);
        res.status(500).json({ error: "No se pudo aprobar la solicitud." });
    }
});

platformAdminRouter.post("/requests/:requestCode/reject", async (req, res) => {
    const { requestCode } = req.params;

    try {
        const outcome = await withConnection(async (connection) => {
            const requestResult = await connection.execute<{ STATUS: string }>(
                `SELECT status FROM election_request WHERE request_code = :requestCode`,
                { requestCode }
            );

            const requestRow = requestResult.rows?.[0];

            if (!requestRow) {
                return "NOT_FOUND" as const;
            }
            if (requestRow.STATUS !== "PENDING") {
                return "NOT_PENDING" as const;
            }

            await connection.execute(
                `UPDATE election_request SET status = 'REJECTED' WHERE request_code = :requestCode`,
                { requestCode }
            );

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: null,
                affectedTableName: "ELECTION_REQUEST",
                affectedRecordId: requestCode,
                operationType: "REJECT_REQUEST",
                newValue: "STATUS=REJECTED",
            });

            return "OK" as const;
        });

        if (outcome === "NOT_FOUND") {
            res.status(404).json({ error: "Solicitud no encontrada." });
            return;
        }
        if (outcome === "NOT_PENDING") {
            res.status(409).json({ error: "La solicitud ya fue procesada anteriormente." });
            return;
        }

        res.json({ message: "Solicitud rechazada." });
    } catch (error) {
        console.error("Error rechazando solicitud:", error);
        res.status(500).json({ error: "No se pudo rechazar la solicitud." });
    }
});

// --- Vista global de procesos y auditoría ---

platformAdminRouter.get("/processes", async (_req, res) => {
    try {
        const rows = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT
                    ep.process_code, ep.process_name, ep.status,
                    ep.start_timestamp, ep.end_timestamp,
                    NVL(co.trade_name, co.legal_name) AS organization_name
                FROM election_process ep
                JOIN election_request er ON er.election_request_id = ep.election_request_id
                JOIN client_organization co ON co.client_organization_id = er.client_organization_id
                ORDER BY ep.election_process_id DESC`
            );
            return result.rows ?? [];
        });

        res.json({ processes: rows });
    } catch (error) {
        console.error("Error listando procesos globales:", error);
        res.status(500).json({ error: "No se pudieron obtener los procesos electorales." });
    }
});

platformAdminRouter.get("/audit", async (_req, res) => {
    try {
        const rows = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT
                    ar.audit_record_id, ar.affected_table_name, ar.affected_record_id,
                    ar.operation_type, ar.operation_timestamp, ar.old_value, ar.new_value,
                    su.username
                FROM audit_record ar
                LEFT JOIN system_user su ON su.system_user_id = ar.system_user_id
                ORDER BY ar.audit_record_id DESC
                FETCH FIRST 50 ROWS ONLY`
            );
            return result.rows ?? [];
        });

        res.json({ auditRecords: rows });
    } catch (error) {
        console.error("Error listando auditoría global:", error);
        res.status(500).json({ error: "No se pudo obtener la auditoría." });
    }
});
