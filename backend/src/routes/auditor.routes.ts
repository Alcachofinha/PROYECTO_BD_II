import { Router } from "express";
import { withConnection } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";
import { findProcessScopedToOrg } from "../utils/orgScope";

export const auditorRouter = Router();

auditorRouter.use(requireAuth, requireRole("AUDITOR"));

function getOrgId(req: import("express").Request): number {
    const orgId = req.user?.clientOrganizationId;
    if (orgId === null || orgId === undefined) {
        throw new Error("AUDITOR sin client_organization_id asignado");
    }
    return orgId;
}

auditorRouter.get("/processes", async (req, res) => {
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
        console.error("Error listando procesos (auditor):", error);
        res.status(500).json({ error: "No se pudieron obtener los procesos electorales." });
    }
});

auditorRouter.get("/processes/:processCode/results", async (req, res) => {
    const organizationId = getOrgId(req);
    const { processCode } = req.params;

    try {
        const data = await withConnection(async (connection) => {
            const scoped = await findProcessScopedToOrg(connection, processCode, organizationId);
            if (!scoped) {
                return null;
            }

            const resultsResult = await connection.execute(
                `SELECT
                    NVL(c.candidate_name, vo.option_name) AS alternative_name,
                    er.total_votes, er.vote_percentage, er.result_rank, er.is_winner
                FROM election_result er
                LEFT JOIN candidate c ON c.candidate_id = er.candidate_id
                LEFT JOIN voting_option vo ON vo.voting_option_id = er.voting_option_id
                WHERE er.election_process_id = :id
                ORDER BY er.result_rank, alternative_name`,
                { id: scoped.ELECTION_PROCESS_ID }
            );

            return resultsResult.rows ?? [];
        });

        if (data === null) {
            res.status(404).json({ error: "Proceso no encontrado en su organización." });
            return;
        }

        res.json({ results: data });
    } catch (error) {
        console.error("Error obteniendo resultados (auditor):", error);
        res.status(500).json({ error: "No se pudieron obtener los resultados." });
    }
});

auditorRouter.get("/audit", async (req, res) => {
    const organizationId = getOrgId(req);

    try {
        const rows = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT
                    ar.audit_record_id, ar.affected_table_name, ar.affected_record_id,
                    ar.operation_type, ar.operation_timestamp, ar.old_value, ar.new_value,
                    su.username
                FROM audit_record ar
                LEFT JOIN system_user su ON su.system_user_id = ar.system_user_id
                LEFT JOIN election_process ep ON ep.election_process_id = ar.election_process_id
                LEFT JOIN election_request er ON er.election_request_id = ep.election_request_id
                WHERE su.client_organization_id = :organizationId
                   OR er.client_organization_id = :organizationId
                ORDER BY ar.audit_record_id DESC
                FETCH FIRST 50 ROWS ONLY`,
                { organizationId }
            );
            return result.rows ?? [];
        });

        res.json({ auditRecords: rows });
    } catch (error) {
        console.error("Error listando auditoría (auditor):", error);
        res.status(500).json({ error: "No se pudo obtener la auditoría." });
    }
});
