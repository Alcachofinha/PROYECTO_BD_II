import { Router } from "express";
import multer from "multer";
import oracledb from "oracledb";
import { parse } from "csv-parse/sync";
import { withConnection } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";
import { insertAuditRecord } from "../utils/audit";
import { generateTimestampCode, generateVoterCode } from "../utils/codes";
import { findProcessScopedToOrg, isConsolidatableProcessStatus, isWritableProcessStatus } from "../utils/orgScope";
import { computeVoterAccessToken } from "../utils/voterToken";

export const orgAdminRouter = Router();
const upload = multer({ storage: multer.memoryStorage() });

orgAdminRouter.use(requireAuth, requireRole("ORG_ADMIN"));

function getOrgId(req: import("express").Request): number {
    const orgId = req.user?.clientOrganizationId;
    if (orgId === null || orgId === undefined) {
        throw new Error("ORG_ADMIN sin client_organization_id asignado");
    }
    return orgId;
}

orgAdminRouter.get("/dashboard", async (req, res) => {
    const organizationId = getOrgId(req);

    try {
        const summary = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT
                    (SELECT COUNT(*) FROM election_request er WHERE er.client_organization_id = :organizationId) AS total_requests,
                    (SELECT COUNT(*) FROM election_process ep
                        JOIN election_request er ON er.election_request_id = ep.election_request_id
                        WHERE er.client_organization_id = :organizationId) AS total_processes,
                    (SELECT COUNT(*) FROM candidate c
                        JOIN election_process ep ON ep.election_process_id = c.election_process_id
                        JOIN election_request er ON er.election_request_id = ep.election_request_id
                        WHERE er.client_organization_id = :organizationId) AS total_candidates,
                    (SELECT COUNT(*) FROM electronic_vote ev
                        JOIN election_process ep ON ep.election_process_id = ev.election_process_id
                        JOIN election_request er ON er.election_request_id = ep.election_request_id
                        WHERE er.client_organization_id = :organizationId) AS total_votes
                FROM dual`,
                { organizationId }
            );
            return result.rows?.[0] ?? null;
        });

        res.json({ summary });
    } catch (error) {
        console.error("Error obteniendo dashboard de organización:", error);
        res.status(500).json({ error: "No se pudo obtener el resumen de la organización." });
    }
});

// --- Catálogo de tipos de elección (compartido entre organizaciones) ---

orgAdminRouter.get("/election-types", async (_req, res) => {
    try {
        const rows = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT election_type_id, type_code, type_name, voting_modality, max_choices_per_vote, allow_blank_vote
                FROM election_type
                WHERE is_active = 'Y'
                ORDER BY election_type_id`
            );
            return result.rows ?? [];
        });

        res.json({ electionTypes: rows });
    } catch (error) {
        console.error("Error listando tipos de elección:", error);
        res.status(500).json({ error: "No se pudieron obtener los tipos de elección." });
    }
});

interface CreateElectionTypeBody {
    typeName?: string;
    description?: string;
    votingModality?: string;
    maxChoicesPerVote?: number;
    allowBlankVote?: "Y" | "N";
}

orgAdminRouter.post("/election-types", async (req, res) => {
    const { typeName, description, votingModality, maxChoicesPerVote, allowBlankVote } =
        req.body as CreateElectionTypeBody;

    if (!typeName || !votingModality || !maxChoicesPerVote || maxChoicesPerVote <= 0) {
        res.status(400).json({ error: "Debe indicar nombre, modalidad y máximo de alternativas (> 0)." });
        return;
    }

    try {
        const typeCode = generateTimestampCode("ET");

        await withConnection(async (connection) => {
            await connection.execute(
                `INSERT INTO election_type (
                    type_code, type_name, description, voting_modality,
                    max_choices_per_vote, allow_blank_vote, is_active
                ) VALUES (
                    :typeCode, :typeName, :description, :votingModality,
                    :maxChoicesPerVote, :allowBlankVote, 'Y'
                )`,
                {
                    typeCode,
                    typeName,
                    description: description ?? null,
                    votingModality,
                    maxChoicesPerVote,
                    allowBlankVote: allowBlankVote === "Y" ? "Y" : "N",
                }
            );

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: null,
                affectedTableName: "ELECTION_TYPE",
                affectedRecordId: typeCode,
                operationType: "CREATE_ELECTION_TYPE",
                newValue: `TYPE_NAME=${typeName}`,
            });
        });

        res.status(201).json({ message: "Tipo de elección creado correctamente.", typeCode });
    } catch (error) {
        console.error("Error creando tipo de elección:", error);
        res.status(500).json({ error: "No se pudo crear el tipo de elección." });
    }
});

// --- Solicitudes de elección (election_request, requieren aprobación de PLATFORM_ADMIN) ---

orgAdminRouter.get("/requests", async (req, res) => {
    const organizationId = getOrgId(req);

    try {
        const rows = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT
                    er.request_code,
                    er.request_title,
                    er.status,
                    er.requested_start_date,
                    er.requested_end_date,
                    er.estimated_voter_count,
                    er.requested_at,
                    et.type_name
                FROM election_request er
                JOIN election_type et ON et.election_type_id = er.requested_election_type_id
                WHERE er.client_organization_id = :organizationId
                ORDER BY er.election_request_id DESC`,
                { organizationId }
            );
            return result.rows ?? [];
        });

        res.json({ requests: rows });
    } catch (error) {
        console.error("Error listando solicitudes:", error);
        res.status(500).json({ error: "No se pudieron obtener las solicitudes." });
    }
});

interface CreateRequestBody {
    electionTypeId?: number;
    requestTitle?: string;
    requestedStartDate?: string;
    requestedEndDate?: string;
    estimatedVoterCount?: number;
}

orgAdminRouter.post("/requests", async (req, res) => {
    const organizationId = getOrgId(req);
    const { electionTypeId, requestTitle, requestedStartDate, requestedEndDate, estimatedVoterCount } =
        req.body as CreateRequestBody;

    if (!electionTypeId || !requestTitle || !requestedStartDate || !requestedEndDate) {
        res.status(400).json({
            error: "Debe indicar tipo de elección, título, fecha de inicio y fecha de cierre solicitadas.",
        });
        return;
    }

    const startDate = new Date(requestedStartDate);
    const endDate = new Date(requestedEndDate);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || startDate >= endDate) {
        res.status(400).json({ error: "Las fechas solicitadas no son válidas." });
        return;
    }

    try {
        const requestCode = generateTimestampCode("REQ");

        await withConnection(async (connection) => {
            const result = await connection.execute(
                `INSERT INTO election_request (
                    client_organization_id,
                    requested_election_type_id,
                    request_code,
                    request_title,
                    requested_start_date,
                    requested_end_date,
                    estimated_voter_count,
                    status,
                    requested_at
                ) VALUES (
                    :organizationId,
                    :electionTypeId,
                    :requestCode,
                    :requestTitle,
                    :requestedStartDate,
                    :requestedEndDate,
                    :estimatedVoterCount,
                    'PENDING',
                    SYSTIMESTAMP
                )
                RETURNING election_request_id INTO :requestId`,
                {
                    organizationId,
                    electionTypeId,
                    requestCode,
                    requestTitle,
                    requestedStartDate: startDate,
                    requestedEndDate: endDate,
                    estimatedVoterCount: estimatedVoterCount ?? null,
                    requestId: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
                }
            );

            const requestId = (result.outBinds as { requestId: number[] }).requestId[0];

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: null,
                affectedTableName: "ELECTION_REQUEST",
                affectedRecordId: String(requestId),
                operationType: "CREATE_REQUEST",
                newValue: `REQUEST_CODE=${requestCode}; STATUS=PENDING`,
            });
        });

        res.status(201).json({ message: "Solicitud de elección creada. Queda pendiente de aprobación.", requestCode });
    } catch (error) {
        console.error("Error creando solicitud de elección:", error);
        res.status(500).json({ error: "No se pudo crear la solicitud de elección." });
    }
});

// --- Procesos electorales propios ---

orgAdminRouter.get("/processes", async (req, res) => {
    const organizationId = getOrgId(req);

    try {
        const rows = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT ep.process_code, ep.process_name, ep.status, ep.start_timestamp, ep.end_timestamp
                FROM election_process ep
                JOIN election_request er ON er.election_request_id = ep.election_request_id
                WHERE er.client_organization_id = :organizationId
                ORDER BY ep.election_process_id DESC`,
                { organizationId }
            );
            return result.rows ?? [];
        });

        res.json({ processes: rows });
    } catch (error) {
        console.error("Error listando procesos de la organización:", error);
        res.status(500).json({ error: "No se pudieron obtener los procesos electorales." });
    }
});

orgAdminRouter.get("/processes/:processCode", async (req, res) => {
    const organizationId = getOrgId(req);
    const { processCode } = req.params;

    try {
        const data = await withConnection(async (connection) => {
            const scoped = await findProcessScopedToOrg(connection, processCode, organizationId);
            if (!scoped) {
                return null;
            }

            const processResult = await connection.execute(
                `SELECT process_code, process_name, status, start_timestamp, end_timestamp, social_impact_statement
                FROM election_process
                WHERE election_process_id = :id`,
                { id: scoped.ELECTION_PROCESS_ID }
            );

            const statsResult = await connection.execute(
                `SELECT
                    (SELECT COUNT(*) FROM candidate WHERE election_process_id = :id) AS total_candidates,
                    (SELECT COUNT(*) FROM voting_option WHERE election_process_id = :id) AS total_options,
                    (SELECT COUNT(*) FROM voter v JOIN voter_roll vr ON vr.voter_roll_id = v.voter_roll_id
                        WHERE vr.election_process_id = :id) AS total_voters,
                    (SELECT COUNT(*) FROM electronic_vote WHERE election_process_id = :id) AS total_votes
                FROM dual`,
                { id: scoped.ELECTION_PROCESS_ID }
            );

            return { process: processResult.rows?.[0] ?? null, stats: statsResult.rows?.[0] ?? null };
        });

        if (!data) {
            res.status(404).json({ error: "Proceso no encontrado en su organización." });
            return;
        }

        res.json(data);
    } catch (error) {
        console.error("Error obteniendo detalle del proceso:", error);
        res.status(500).json({ error: "No se pudo obtener el detalle del proceso." });
    }
});

interface CreateCandidateBody {
    candidateName?: string;
    candidateListName?: string;
    profileSummary?: string;
}

orgAdminRouter.post("/processes/:processCode/candidates", async (req, res) => {
    const organizationId = getOrgId(req);
    const { processCode } = req.params;
    const { candidateName, candidateListName, profileSummary } = req.body as CreateCandidateBody;

    if (!candidateName) {
        res.status(400).json({ error: "Debe indicar el nombre del candidato." });
        return;
    }

    try {
        const outcome = await withConnection(async (connection) => {
            const scoped = await findProcessScopedToOrg(connection, processCode, organizationId);
            if (!scoped) {
                return "NOT_FOUND" as const;
            }

            if (!isWritableProcessStatus(scoped.STATUS)) {
                return "NOT_WRITABLE" as const;
            }

            const orderResult = await connection.execute<{ NEXT_ORDER: number }>(
                `SELECT NVL(MAX(display_order), 0) + 1 AS next_order FROM candidate WHERE election_process_id = :id`,
                { id: scoped.ELECTION_PROCESS_ID }
            );
            const displayOrder = orderResult.rows?.[0]?.NEXT_ORDER ?? 1;
            const candidateCode = generateTimestampCode("CAND");

            await connection.execute(
                `INSERT INTO candidate (
                    election_process_id, candidate_code, candidate_name,
                    candidate_list_name, profile_summary, display_order, status
                ) VALUES (
                    :processId, :candidateCode, :candidateName,
                    :candidateListName, :profileSummary, :displayOrder, 'ACTIVE'
                )`,
                {
                    processId: scoped.ELECTION_PROCESS_ID,
                    candidateCode,
                    candidateName,
                    candidateListName: candidateListName ?? null,
                    profileSummary: profileSummary ?? null,
                    displayOrder,
                }
            );

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: scoped.ELECTION_PROCESS_ID,
                affectedTableName: "CANDIDATE",
                affectedRecordId: candidateCode,
                operationType: "CREATE_CANDIDATE",
                newValue: `CANDIDATE_NAME=${candidateName}`,
            });

            return "OK" as const;
        });

        if (outcome === "NOT_FOUND") {
            res.status(404).json({ error: "Proceso no encontrado en su organización." });
            return;
        }
        if (outcome === "NOT_WRITABLE") {
            res.status(409).json({
                error: "No se pueden agregar candidatos: el proceso ya no está en borrador ni programado.",
            });
            return;
        }

        res.status(201).json({ message: "Candidato creado correctamente." });
    } catch (error) {
        console.error("Error creando candidato:", error);
        res.status(500).json({ error: "No se pudo crear el candidato." });
    }
});

interface CreateOptionBody {
    optionName?: string;
    optionDescription?: string;
    isBlankOption?: "Y" | "N";
}

orgAdminRouter.post("/processes/:processCode/options", async (req, res) => {
    const organizationId = getOrgId(req);
    const { processCode } = req.params;
    const { optionName, optionDescription, isBlankOption } = req.body as CreateOptionBody;

    if (!optionName) {
        res.status(400).json({ error: "Debe indicar el nombre de la opción." });
        return;
    }

    try {
        const outcome = await withConnection(async (connection) => {
            const scoped = await findProcessScopedToOrg(connection, processCode, organizationId);
            if (!scoped) {
                return "NOT_FOUND" as const;
            }

            if (!isWritableProcessStatus(scoped.STATUS)) {
                return "NOT_WRITABLE" as const;
            }

            const orderResult = await connection.execute<{ NEXT_ORDER: number }>(
                `SELECT NVL(MAX(display_order), 0) + 1 AS next_order FROM voting_option WHERE election_process_id = :id`,
                { id: scoped.ELECTION_PROCESS_ID }
            );
            const displayOrder = orderResult.rows?.[0]?.NEXT_ORDER ?? 1;
            const optionCode = generateTimestampCode("OPT");

            await connection.execute(
                `INSERT INTO voting_option (
                    election_process_id, option_code, option_name,
                    option_description, display_order, is_blank_option, status
                ) VALUES (
                    :processId, :optionCode, :optionName,
                    :optionDescription, :displayOrder, :isBlankOption, 'ACTIVE'
                )`,
                {
                    processId: scoped.ELECTION_PROCESS_ID,
                    optionCode,
                    optionName,
                    optionDescription: optionDescription ?? null,
                    displayOrder,
                    isBlankOption: isBlankOption === "Y" ? "Y" : "N",
                }
            );

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: scoped.ELECTION_PROCESS_ID,
                affectedTableName: "VOTING_OPTION",
                affectedRecordId: optionCode,
                operationType: "CREATE_OPTION",
                newValue: `OPTION_NAME=${optionName}`,
            });

            return "OK" as const;
        });

        if (outcome === "NOT_FOUND") {
            res.status(404).json({ error: "Proceso no encontrado en su organización." });
            return;
        }
        if (outcome === "NOT_WRITABLE") {
            res.status(409).json({
                error: "No se pueden agregar opciones: el proceso ya no está en borrador ni programado.",
            });
            return;
        }

        res.status(201).json({ message: "Opción de votación creada correctamente." });
    } catch (error) {
        console.error("Error creando opción:", error);
        res.status(500).json({ error: "No se pudo crear la opción de votación." });
    }
});

orgAdminRouter.get("/processes/:processCode/voters", async (req, res) => {
    const organizationId = getOrgId(req);
    const { processCode } = req.params;

    try {
        const outcome = await withConnection(async (connection) => {
            const scoped = await findProcessScopedToOrg(connection, processCode, organizationId);
            if (!scoped) {
                return null;
            }

            const votersResult = await connection.execute<{
                VOTER_CODE: string;
                DOCUMENT_TYPE: string;
                DOCUMENT_NUMBER: string;
                FULL_NAME: string;
                EMAIL: string | null;
                IS_AUTHORIZED: string;
                VOTE_STATUS: string;
                VOTER_ROLL_ID: number;
            }>(
                `SELECT
                    v.voter_code, v.document_type, v.document_number, v.full_name,
                    v.email, v.is_authorized, v.vote_status, vr.voter_roll_id
                FROM voter v
                JOIN voter_roll vr ON vr.voter_roll_id = v.voter_roll_id
                WHERE vr.election_process_id = :id
                ORDER BY v.voter_id DESC`,
                { id: scoped.ELECTION_PROCESS_ID }
            );

            return (votersResult.rows ?? []).map((row) => ({
                ...row,
                ACCESS_TOKEN: computeVoterAccessToken(row.VOTER_ROLL_ID, row.DOCUMENT_NUMBER, row.VOTER_CODE),
            }));
        });

        if (outcome === null) {
            res.status(404).json({ error: "Proceso no encontrado en su organización." });
            return;
        }

        res.json({ voters: outcome });
    } catch (error) {
        console.error("Error listando padrón:", error);
        res.status(500).json({ error: "No se pudo obtener el padrón electoral." });
    }
});

interface RegisterVoterBody {
    documentType?: string;
    documentNumber?: string;
    fullName?: string;
    email?: string;
}

orgAdminRouter.post("/processes/:processCode/voters", async (req, res) => {
    const organizationId = getOrgId(req);
    const { processCode } = req.params;
    const { documentType, documentNumber, fullName, email } = req.body as RegisterVoterBody;

    if (!documentType || !documentNumber || !fullName) {
        res.status(400).json({ error: "Debe completar tipo de identificador, identificador y nombre completo." });
        return;
    }

    try {
        const outcome = await withConnection(async (connection) => {
            const scoped = await findProcessScopedToOrg(connection, processCode, organizationId);
            if (!scoped) {
                return "NOT_FOUND" as const;
            }

            if (!isWritableProcessStatus(scoped.STATUS)) {
                return "NOT_WRITABLE" as const;
            }

            const rollResult = await connection.execute<{ VOTER_ROLL_ID: number }>(
                `SELECT voter_roll_id FROM voter_roll WHERE election_process_id = :id`,
                { id: scoped.ELECTION_PROCESS_ID }
            );
            const voterRollId = rollResult.rows?.[0]?.VOTER_ROLL_ID;

            if (!voterRollId) {
                return "NO_ROLL" as const;
            }

            const existsResult = await connection.execute<{ TOTAL: number }>(
                `SELECT COUNT(*) AS total FROM voter
                WHERE voter_roll_id = :voterRollId
                  AND document_type = :documentType
                  AND document_number = :documentNumber`,
                { voterRollId, documentType, documentNumber }
            );

            if ((existsResult.rows?.[0]?.TOTAL ?? 0) > 0) {
                return "DUPLICATE" as const;
            }

            const voterCode = await generateVoterCode(connection);

            await connection.execute(
                `INSERT INTO voter (
                    voter_roll_id, voter_code, document_type, document_number,
                    full_name, email, authentication_method, is_authorized, vote_status
                ) VALUES (
                    :voterRollId, :voterCode, :documentType, :documentNumber,
                    :fullName, :email, 'DOCUMENT_TOKEN', 'Y', 'PENDING'
                )`,
                { voterRollId, voterCode, documentType, documentNumber, fullName, email: email ?? null }
            );

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: scoped.ELECTION_PROCESS_ID,
                affectedTableName: "VOTER",
                affectedRecordId: voterCode,
                operationType: "REGISTER_VOTER",
                newValue: `DOCUMENT_NUMBER=${documentNumber}`,
            });

            return {
                voterCode,
                accessToken: computeVoterAccessToken(voterRollId, documentNumber, voterCode),
            };
        });

        if (outcome === "NOT_FOUND") {
            res.status(404).json({ error: "Proceso no encontrado en su organización." });
            return;
        }
        if (outcome === "NOT_WRITABLE") {
            res.status(409).json({
                error: "No se pueden agregar votantes: el proceso ya no está en borrador ni programado.",
            });
            return;
        }
        if (outcome === "NO_ROLL") {
            res.status(409).json({ error: "El proceso no tiene padrón electoral asociado." });
            return;
        }
        if (outcome === "DUPLICATE") {
            res.status(409).json({ error: "Este identificador ya existe en el padrón del proceso." });
            return;
        }

        res.status(201).json({
            message: "Votante agregado al padrón correctamente.",
            voterCode: outcome.voterCode,
            accessToken: outcome.accessToken,
        });
    } catch (error) {
        console.error("Error registrando votante:", error);
        res.status(500).json({ error: "No se pudo registrar el votante." });
    }
});

orgAdminRouter.post(
    "/processes/:processCode/voters/upload",
    upload.single("file"),
    async (req, res) => {
        const organizationId = getOrgId(req);
        const { processCode } = req.params;

        if (!req.file) {
            res.status(400).json({ error: "Debe adjuntar un archivo CSV." });
            return;
        }

        let records: Array<Record<string, string>>;
        try {
            records = parse(req.file.buffer.toString("utf-8"), {
                columns: (headers: string[]) => headers.map((header) => header.trim().toLowerCase()),
                skip_empty_lines: true,
                trim: true,
            });
        } catch {
            res.status(400).json({ error: "No se pudo leer el archivo CSV." });
            return;
        }

        const requiredHeaders = ["document_type", "document_number", "full_name"];
        if (records.length > 0) {
            const headers = Object.keys(records[0]);
            const missing = requiredHeaders.filter((header) => !headers.includes(header));
            if (missing.length > 0) {
                res.status(400).json({
                    error: `El CSV debe tener las columnas: ${requiredHeaders.join(", ")}. Faltan: ${missing.join(", ")}.`,
                });
                return;
            }
        }

        try {
            const outcome = await withConnection(async (connection) => {
                const scoped = await findProcessScopedToOrg(connection, processCode, organizationId);
                if (!scoped) {
                    return "NOT_FOUND" as const;
                }

                if (!isWritableProcessStatus(scoped.STATUS)) {
                    return "NOT_WRITABLE" as const;
                }

                const rollResult = await connection.execute<{ VOTER_ROLL_ID: number }>(
                    `SELECT voter_roll_id FROM voter_roll WHERE election_process_id = :id`,
                    { id: scoped.ELECTION_PROCESS_ID }
                );
                const voterRollId = rollResult.rows?.[0]?.VOTER_ROLL_ID;

                if (!voterRollId) {
                    return "NO_ROLL" as const;
                }

                let insertedCount = 0;
                let duplicateCount = 0;
                let errorCount = 0;
                const errors: string[] = [];
                const issuedTokens: Array<{ documentNumber: string; voterCode: string; accessToken: string }> = [];

                for (let i = 0; i < records.length; i += 1) {
                    const row = records[i];
                    const documentType = (row.document_type ?? "").toUpperCase();
                    const documentNumber = row.document_number ?? "";
                    const fullName = row.full_name ?? "";
                    const email = row.email ?? "";

                    if (!documentType || !documentNumber || !fullName) {
                        errorCount += 1;
                        errors.push(`Línea ${i + 2}: faltan document_type, document_number o full_name.`);
                        continue;
                    }

                    const existsResult = await connection.execute<{ TOTAL: number }>(
                        `SELECT COUNT(*) AS total FROM voter
                        WHERE voter_roll_id = :voterRollId
                          AND UPPER(document_number) = UPPER(:documentNumber)`,
                        { voterRollId, documentNumber }
                    );

                    if ((existsResult.rows?.[0]?.TOTAL ?? 0) > 0) {
                        duplicateCount += 1;
                        continue;
                    }

                    const voterCode = await generateVoterCode(connection);

                    await connection.execute(
                        `INSERT INTO voter (
                            voter_roll_id, voter_code, document_type, document_number,
                            full_name, email, authentication_method, is_authorized, vote_status
                        ) VALUES (
                            :voterRollId, :voterCode, :documentType, :documentNumber,
                            :fullName, :email, 'DOCUMENT_TOKEN', 'Y', 'PENDING'
                        )`,
                        { voterRollId, voterCode, documentType, documentNumber, fullName, email: email || null }
                    );

                    issuedTokens.push({
                        documentNumber,
                        voterCode,
                        accessToken: computeVoterAccessToken(voterRollId, documentNumber, voterCode),
                    });
                    insertedCount += 1;
                }

                await insertAuditRecord(connection, {
                    systemUserId: req.user!.systemUserId,
                    electionProcessId: scoped.ELECTION_PROCESS_ID,
                    affectedTableName: "VOTER",
                    affectedRecordId: processCode,
                    operationType: "UPLOAD_VOTER_ROLL",
                    newValue: `INSERTED=${insertedCount}; DUPLICATES=${duplicateCount}; ERRORS=${errorCount}`,
                });

                return { insertedCount, duplicateCount, errorCount, errors, issuedTokens };
            });

            if (outcome === "NOT_FOUND") {
                res.status(404).json({ error: "Proceso no encontrado en su organización." });
                return;
            }
            if (outcome === "NOT_WRITABLE") {
                res.status(409).json({
                    error: "No se pueden agregar votantes: el proceso ya no está en borrador ni programado.",
                });
                return;
            }
            if (outcome === "NO_ROLL") {
                res.status(409).json({ error: "El proceso no tiene padrón electoral asociado." });
                return;
            }

            res.json({ message: "Carga masiva de padrón procesada correctamente.", summary: outcome });
        } catch (error) {
            console.error("Error procesando CSV:", error);
            res.status(500).json({ error: "No se pudo procesar el archivo CSV." });
        }
    }
);

orgAdminRouter.post("/processes/:processCode/consolidate", async (req, res) => {
    const organizationId = getOrgId(req);
    const { processCode } = req.params;

    try {
        const outcome = await withConnection(async (connection) => {
            const scoped = await findProcessScopedToOrg(connection, processCode, organizationId);
            if (!scoped) {
                return "NOT_FOUND" as const;
            }

            if (!isConsolidatableProcessStatus(scoped.STATUS)) {
                return "NOT_CLOSED" as const;
            }

            await connection.execute(
                `BEGIN
                    pkg_vote_processing.consolidate_election_results(
                        p_process_code => :processCode
                    );
                END;`,
                { processCode }
            );

            await insertAuditRecord(connection, {
                systemUserId: req.user!.systemUserId,
                electionProcessId: scoped.ELECTION_PROCESS_ID,
                affectedTableName: "ELECTION_RESULT",
                affectedRecordId: processCode,
                operationType: "CONSOLIDATE_RESULTS",
                newValue: null,
            });

            return "OK" as const;
        });

        if (outcome === "NOT_FOUND") {
            res.status(404).json({ error: "Proceso no encontrado en su organización." });
            return;
        }
        if (outcome === "NOT_CLOSED") {
            res.status(409).json({ error: "Solo se puede consolidar un proceso que ya cerró (CLOSED)." });
            return;
        }

        res.json({ message: "Resultados consolidados correctamente." });
    } catch (error) {
        console.error("Error consolidando resultados:", error);
        res.status(422).json({
            error: "No se pudo consolidar. Verifique que existan votos válidos para este proceso.",
        });
    }
});
