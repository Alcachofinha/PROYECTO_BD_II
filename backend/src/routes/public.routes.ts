import { Router } from "express";
import { withConnection } from "../config/db";
import { getFriendlyVoteError } from "../utils/oracleErrors";
import { isValidVoterAccessToken } from "../utils/voterToken";
import { voteRateLimiter } from "../middleware/rateLimit";

export const publicRouter = Router();

const VERIFIABLE_STATUSES = ["ACTIVE", "CLOSED"];

publicRouter.get("/processes/:processCode/summary", async (req, res) => {
    const { processCode } = req.params;

    try {
        const row = await withConnection(async (connection) => {
            const placeholders = VERIFIABLE_STATUSES.map((_, i) => `:status${i}`).join(", ");
            const binds = Object.fromEntries(VERIFIABLE_STATUSES.map((value, i) => [`status${i}`, value]));

            const result = await connection.execute(
                `SELECT
                    process_code,
                    process_name,
                    status,
                    start_timestamp,
                    end_timestamp
                FROM election_process
                WHERE process_code = :processCode
                  AND status IN (${placeholders})`,
                { processCode, ...binds }
            );
            return result.rows?.[0] as Record<string, unknown> | undefined;
        });

        if (!row) {
            res.status(404).json({ error: "Proceso electoral no encontrado o no disponible públicamente." });
            return;
        }

        res.json({ process: row });
    } catch (error) {
        console.error("Error obteniendo resumen del proceso:", error);
        res.status(500).json({ error: "No se pudo obtener el proceso electoral." });
    }
});

publicRouter.get("/processes/:processCode", async (req, res) => {
    const { processCode } = req.params;

    try {
        const data = await withConnection(async (connection) => {
            const processResult = await connection.execute(
                `SELECT
                    process_code,
                    process_name,
                    status,
                    start_timestamp,
                    end_timestamp,
                    social_impact_statement
                FROM election_process
                WHERE process_code = :processCode
                  AND status = 'ACTIVE'`,
                { processCode }
            );

            const processRow = processResult.rows?.[0] as Record<string, unknown> | undefined;

            if (!processRow) {
                return null;
            }

            const alternativesResult = await connection.execute(
                `SELECT
                    'CANDIDATE' AS alternative_type,
                    candidate_code AS alternative_code,
                    candidate_name AS alternative_name
                FROM candidate c
                JOIN election_process ep ON ep.election_process_id = c.election_process_id
                WHERE ep.process_code = :processCode
                  AND c.status = 'ACTIVE'

                UNION ALL

                SELECT
                    'OPTION' AS alternative_type,
                    option_code AS alternative_code,
                    option_name AS alternative_name
                FROM voting_option vo
                JOIN election_process ep ON ep.election_process_id = vo.election_process_id
                WHERE ep.process_code = :processCode
                  AND vo.status = 'ACTIVE'

                ORDER BY alternative_name`,
                { processCode }
            );

            return {
                process: processRow,
                alternatives: alternativesResult.rows ?? [],
            };
        });

        if (!data) {
            res.status(404).json({ error: "Proceso electoral no encontrado." });
            return;
        }

        res.json(data);
    } catch (error) {
        console.error("Error obteniendo detalle del proceso:", error);
        res.status(500).json({ error: "No se pudo obtener el detalle del proceso electoral." });
    }
});

interface VoteRequestBody {
    processCode?: string;
    voterIdentifier?: string;
    accessToken?: string;
    alternativeType?: "CANDIDATE" | "OPTION";
    alternativeCode?: string;
}

publicRouter.post("/vote", voteRateLimiter, async (req, res) => {
    const { processCode, voterIdentifier, accessToken, alternativeType, alternativeCode } =
        req.body as VoteRequestBody;

    if (!processCode || !voterIdentifier || !accessToken || !alternativeType || !alternativeCode) {
        res.status(400).json({
            error: "Debe indicar proceso, identificador, token de acceso y alternativa seleccionada.",
        });
        return;
    }

    const candidateCode = alternativeType === "CANDIDATE" ? alternativeCode : null;
    const optionCode = alternativeType === "OPTION" ? alternativeCode : null;

    try {
        const result = await withConnection(async (connection) => {
            const voterResult = await connection.execute<{
                VOTER_CODE: string;
                VOTER_ROLL_ID: number;
                FULL_NAME: string;
                IS_AUTHORIZED: string;
                VOTE_STATUS: string;
                PROCESS_STATUS: string;
            }>(
                `SELECT
                    v.voter_code,
                    v.voter_roll_id,
                    v.full_name,
                    v.is_authorized,
                    v.vote_status,
                    ep.status AS process_status
                FROM voter v
                JOIN voter_roll vr ON vr.voter_roll_id = v.voter_roll_id
                JOIN election_process ep ON ep.election_process_id = vr.election_process_id
                WHERE ep.process_code = :processCode
                  AND UPPER(v.document_number) = UPPER(:voterIdentifier)`,
                { processCode, voterIdentifier }
            );

            const voter = voterResult.rows?.[0];

            if (!voter) {
                return { status: "INVALID_CREDENTIALS" as const };
            }

            if (voter.PROCESS_STATUS !== "ACTIVE") {
                return { status: "PROCESS_NOT_ACTIVE" as const };
            }

            if (!isValidVoterAccessToken(voter.VOTER_ROLL_ID, voterIdentifier, voter.VOTER_CODE, accessToken)) {
                return { status: "INVALID_CREDENTIALS" as const };
            }

            if (voter.IS_AUTHORIZED !== "Y") {
                return { status: "NOT_AUTHORIZED" as const };
            }

            if (voter.VOTE_STATUS === "VOTED") {
                return { status: "ALREADY_VOTED" as const };
            }

            await connection.execute(
                `BEGIN
                    pkg_vote_processing.cast_electronic_vote(
                        p_process_code   => :processCode,
                        p_voter_code     => :voterCode,
                        p_candidate_code => :candidateCode,
                        p_option_code    => :optionCode
                    );
                END;`,
                {
                    processCode,
                    voterCode: voter.VOTER_CODE,
                    candidateCode,
                    optionCode,
                }
            );

            const receiptResult = await connection.execute(
                `SELECT
                    ev.vote_receipt_code,
                    ev.vote_timestamp
                FROM electronic_vote ev
                JOIN election_process ep ON ep.election_process_id = ev.election_process_id
                JOIN voter v ON v.voter_id = ev.voter_id
                WHERE ep.process_code = :processCode
                  AND v.voter_code = :voterCode
                ORDER BY ev.electronic_vote_id DESC
                FETCH FIRST 1 ROWS ONLY`,
                { processCode, voterCode: voter.VOTER_CODE }
            );

            return {
                status: "OK" as const,
                receipt: receiptResult.rows?.[0] ?? null,
                voterFullName: voter.FULL_NAME,
            };
        });

        if (result.status === "INVALID_CREDENTIALS") {
            res.status(404).json({
                error: "Su identificador o token de acceso no son válidos para este proceso electoral.",
            });
            return;
        }

        if (result.status === "PROCESS_NOT_ACTIVE") {
            res.status(409).json({
                error: "Este proceso electoral no está habilitado para votación en este momento.",
            });
            return;
        }

        if (result.status === "NOT_AUTHORIZED") {
            res.status(403).json({
                error: "Su identificador existe en el padrón, pero no está autorizado para votar en este proceso.",
            });
            return;
        }

        if (result.status === "ALREADY_VOTED") {
            res.status(409).json({
                error: "Su participación ya figura como registrada.",
            });
            return;
        }

        res.json({
            message: "Su voto fue registrado correctamente.",
            receipt: result.receipt,
            voterFullName: result.voterFullName,
        });
    } catch (error) {
        console.error("Error registrando voto:", error);
        res.status(422).json({ error: getFriendlyVoteError(error) });
    }
});

interface VerifyRequestBody {
    processCode?: string;
    voterIdentifier?: string;
}

publicRouter.post("/verify", voteRateLimiter, async (req, res) => {
    const { processCode, voterIdentifier } = req.body as VerifyRequestBody;

    if (!processCode || !voterIdentifier) {
        res.status(400).json({ error: "Debe seleccionar un proceso e ingresar su identificador." });
        return;
    }

    try {
        const row = await withConnection(async (connection) => {
            const result = await connection.execute(
                `SELECT
                    ep.process_name,
                    v.document_type,
                    v.document_number,
                    v.is_authorized,
                    v.vote_status,
                    CASE
                        WHEN EXISTS (
                            SELECT 1 FROM electronic_vote ev
                            WHERE ev.election_process_id = ep.election_process_id
                              AND ev.voter_id = v.voter_id
                        ) THEN 'Y' ELSE 'N'
                    END AS has_vote
                FROM voter v
                JOIN voter_roll vr ON vr.voter_roll_id = v.voter_roll_id
                JOIN election_process ep ON ep.election_process_id = vr.election_process_id
                WHERE ep.process_code = :processCode
                  AND UPPER(v.document_number) = UPPER(:voterIdentifier)
                  AND ep.status IN ('ACTIVE', 'CLOSED')`,
                { processCode, voterIdentifier }
            );

            return result.rows?.[0] as Record<string, unknown> | undefined;
        });

        if (!row) {
            res.json({
                status: "NOT_FOUND",
                title: "No encontrado en el padrón",
                message: "El identificador ingresado no se encuentra registrado en el padrón de este proceso electoral.",
            });
            return;
        }

        if (row.IS_AUTHORIZED !== "Y") {
            res.json({
                status: "NOT_AUTHORIZED",
                title: "Votante no autorizado",
                message: "El identificador existe en el padrón, pero no está autorizado para votar en este proceso.",
                ...row,
            });
            return;
        }

        if (row.HAS_VOTE === "Y" || row.VOTE_STATUS === "VOTED") {
            res.json({
                status: "VOTED",
                title: "Participación registrada",
                message: "Su voto ya fue registrado correctamente para este proceso electoral.",
                ...row,
            });
            return;
        }

        res.json({
            status: "PENDING",
            title: "Habilitado para votar",
            message: "Su identificador está registrado y autorizado. Aún no figura un voto emitido para este proceso.",
            ...row,
        });
    } catch (error) {
        console.error("Error verificando participación:", error);
        res.status(500).json({ error: "No se pudo verificar la participación." });
    }
});

publicRouter.get("/results/:processCode", async (req, res) => {
    const { processCode } = req.params;

    try {
        const data = await withConnection(async (connection) => {
            const summaryResult = await connection.execute(
                `SELECT
                    ep.process_name,
                    COUNT(DISTINCT v.voter_id) AS total_registered_voters,
                    COUNT(DISTINCT ev.electronic_vote_id) AS total_votes_cast
                FROM election_process ep
                LEFT JOIN voter_roll vr ON vr.election_process_id = ep.election_process_id
                LEFT JOIN voter v ON v.voter_roll_id = vr.voter_roll_id
                LEFT JOIN electronic_vote ev ON ev.election_process_id = ep.election_process_id
                WHERE ep.process_code = :processCode
                  AND ep.status = 'CLOSED'
                GROUP BY ep.process_name`,
                { processCode }
            );

            const resultsResult = await connection.execute(
                `SELECT
                    NVL(c.candidate_name, vo.option_name) AS alternative_name,
                    er.total_votes,
                    er.vote_percentage,
                    er.result_rank,
                    er.is_winner
                FROM election_result er
                JOIN election_process ep ON ep.election_process_id = er.election_process_id
                LEFT JOIN candidate c ON c.candidate_id = er.candidate_id
                LEFT JOIN voting_option vo ON vo.voting_option_id = er.voting_option_id
                WHERE ep.process_code = :processCode
                  AND ep.status = 'CLOSED'
                ORDER BY er.result_rank, alternative_name`,
                { processCode }
            );

            return {
                summary: summaryResult.rows?.[0] ?? null,
                results: resultsResult.rows ?? [],
            };
        });

        res.json(data);
    } catch (error) {
        console.error("Error obteniendo resultados del proceso:", error);
        res.status(500).json({ error: "No se pudieron obtener los resultados del proceso." });
    }
});
