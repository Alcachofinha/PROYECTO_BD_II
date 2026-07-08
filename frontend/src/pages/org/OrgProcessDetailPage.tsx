import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiRequest, ApiError } from "../../api/client";
import type { IssuedVoterToken, ProcessDetail, VoterRow } from "../../api/types";

interface ProcessStats {
    TOTAL_CANDIDATES: number;
    TOTAL_OPTIONS: number;
    TOTAL_VOTERS: number;
    TOTAL_VOTES: number;
}

export function OrgProcessDetailPage() {
    const { processCode } = useParams<{ processCode: string }>();
    const [process, setProcess] = useState<ProcessDetail | null>(null);
    const [stats, setStats] = useState<ProcessStats | null>(null);
    const [voters, setVoters] = useState<VoterRow[]>([]);

    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);

    const [candidateName, setCandidateName] = useState("");
    const [optionName, setOptionName] = useState("");
    const [documentType, setDocumentType] = useState("DNI");
    const [documentNumber, setDocumentNumber] = useState("");
    const [fullName, setFullName] = useState("");
    const [csvFile, setCsvFile] = useState<File | null>(null);
    const [lastIssuedToken, setLastIssuedToken] = useState<string | null>(null);
    const [issuedTokens, setIssuedTokens] = useState<IssuedVoterToken[]>([]);

    function loadAll() {
        if (!processCode) return;
        apiRequest<{ process: ProcessDetail; stats: ProcessStats }>(`/org/processes/${processCode}`)
            .then((data) => {
                setProcess(data.process);
                setStats(data.stats);
            })
            .catch((err) => setError(err.message));

        apiRequest<{ voters: VoterRow[] }>(`/org/processes/${processCode}/voters`)
            .then((data) => setVoters(data.voters))
            .catch((err) => setError(err.message));
    }

    useEffect(loadAll, [processCode]);

    async function handleAddCandidate(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setMessage(null);
        try {
            await apiRequest(`/org/processes/${processCode}/candidates`, {
                method: "POST",
                body: { candidateName },
            });
            setCandidateName("");
            setMessage("Candidato creado correctamente.");
            loadAll();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo crear el candidato.");
        }
    }

    async function handleAddOption(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setMessage(null);
        try {
            await apiRequest(`/org/processes/${processCode}/options`, {
                method: "POST",
                body: { optionName },
            });
            setOptionName("");
            setMessage("Opción creada correctamente.");
            loadAll();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo crear la opción.");
        }
    }

    async function handleAddVoter(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setMessage(null);
        setLastIssuedToken(null);
        try {
            const data = await apiRequest<{ message: string; accessToken: string }>(
                `/org/processes/${processCode}/voters`,
                { method: "POST", body: { documentType, documentNumber, fullName } }
            );
            setDocumentNumber("");
            setFullName("");
            setMessage("Votante agregado al padrón.");
            setLastIssuedToken(data.accessToken);
            loadAll();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo registrar el votante.");
        }
    }

    async function handleUploadCsv(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setMessage(null);
        setIssuedTokens([]);
        if (!csvFile) {
            setError("Debe seleccionar un archivo CSV.");
            return;
        }
        const formData = new FormData();
        formData.append("file", csvFile);
        try {
            const data = await apiRequest<{
                summary: {
                    insertedCount: number;
                    duplicateCount: number;
                    errorCount: number;
                    issuedTokens: IssuedVoterToken[];
                };
            }>(`/org/processes/${processCode}/voters/upload`, { method: "POST", body: formData, isFormData: true });
            setMessage(
                `Carga procesada: ${data.summary.insertedCount} agregados, ${data.summary.duplicateCount} duplicados, ${data.summary.errorCount} con errores.`
            );
            setIssuedTokens(data.summary.issuedTokens);
            setCsvFile(null);
            loadAll();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo procesar el CSV.");
        }
    }

    async function handleConsolidate() {
        setError(null);
        setMessage(null);
        try {
            const data = await apiRequest<{ message: string }>(`/org/processes/${processCode}/consolidate`, {
                method: "POST",
            });
            setMessage(data.message);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo consolidar.");
        }
    }

    if (!process) {
        return <p>Cargando...</p>;
    }

    const isWritable = process.STATUS === "DRAFT" || process.STATUS === "SCHEDULED";
    const isConsolidatable = process.STATUS === "CLOSED";
    const isPubliclyVisible = process.STATUS === "ACTIVE" || process.STATUS === "CLOSED";
    const voterLink = `${window.location.origin}/procesos/${process.PROCESS_CODE}`;

    return (
        <div>
            <h1>{process.PROCESS_NAME}</h1>
            <p className="page-subtitle">Código: {process.PROCESS_CODE} · Estado: {process.STATUS}</p>

            {error && <div className="alert alert-error">{error}</div>}
            {message && <div className="alert alert-success">{message}</div>}

            <div className="card">
                <h2>Enlace para votantes</h2>
                {isPubliclyVisible ? (
                    <>
                        <p className="page-subtitle">
                            Comparta este enlace con sus votantes (correo, cartel, código QR). La página se adapta
                            automáticamente según el estado del proceso: mientras está activo permite votar, y una
                            vez cerrado muestra los resultados.
                        </p>
                        <div className="inline-form">
                            <label style={{ flex: 1 }}>
                                Enlace del proceso
                                <input value={voterLink} readOnly onFocus={(e) => e.target.select()} />
                            </label>
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => navigator.clipboard.writeText(voterLink)}
                            >
                                Copiar
                            </button>
                        </div>
                    </>
                ) : (
                    <p className="page-subtitle">
                        El enlace para votantes estará disponible una vez que el proceso esté activo (estado actual:
                        {" "}{process.STATUS}).
                    </p>
                )}
            </div>

            {stats && (
                <div className="card-grid">
                    <div className="stat-tile"><div className="stat-value">{stats.TOTAL_CANDIDATES}</div><div className="stat-label">Candidatos</div></div>
                    <div className="stat-tile"><div className="stat-value">{stats.TOTAL_OPTIONS}</div><div className="stat-label">Opciones</div></div>
                    <div className="stat-tile"><div className="stat-value">{stats.TOTAL_VOTERS}</div><div className="stat-label">Votantes</div></div>
                    <div className="stat-tile"><div className="stat-value">{stats.TOTAL_VOTES}</div><div className="stat-label">Votos</div></div>
                </div>
            )}

            {!isWritable && (
                <div className="alert alert-warning">
                    Este proceso ya no está en borrador ni programado (estado: {process.STATUS}), por lo que no se
                    pueden agregar candidatos, opciones ni votantes.
                </div>
            )}

            {isWritable && (
                <>
                    <div className="card">
                        <h2>Agregar candidato</h2>
                        <form onSubmit={handleAddCandidate} className="inline-form">
                            <label>
                                Nombre del candidato
                                <input value={candidateName} onChange={(e) => setCandidateName(e.target.value)} />
                            </label>
                            <button type="submit">Agregar</button>
                        </form>
                    </div>

                    <div className="card">
                        <h2>Agregar opción de votación</h2>
                        <form onSubmit={handleAddOption} className="inline-form">
                            <label>
                                Nombre de la opción
                                <input value={optionName} onChange={(e) => setOptionName(e.target.value)} />
                            </label>
                            <button type="submit">Agregar</button>
                        </form>
                    </div>

                    <div className="card">
                        <h2>Agregar votante al padrón</h2>
                        <form onSubmit={handleAddVoter} className="inline-form">
                            <label>
                                Tipo de documento
                                <input value={documentType} onChange={(e) => setDocumentType(e.target.value)} />
                            </label>
                            <label>
                                Número de documento
                                <input value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} />
                            </label>
                            <label>
                                Nombre completo
                                <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                            </label>
                            <button type="submit">Agregar</button>
                        </form>
                        {lastIssuedToken && (
                            <p>
                                Token de acceso del votante: <span className="mono">{lastIssuedToken}</span> —
                                entréguelo al votante junto con su número de documento.
                            </p>
                        )}
                    </div>

                    <div className="card">
                        <h2>Cargar padrón desde CSV</h2>
                        <p className="page-subtitle">Columnas requeridas: document_type, document_number, full_name (email opcional).</p>
                        <form onSubmit={handleUploadCsv} className="inline-form">
                            <input
                                type="file"
                                accept=".csv"
                                onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
                            />
                            <button type="submit">Cargar CSV</button>
                        </form>
                        {issuedTokens.length > 0 && (
                            <table>
                                <thead>
                                    <tr>
                                        <th>Documento</th>
                                        <th>Token de acceso</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {issuedTokens.map((issued) => (
                                        <tr key={issued.voterCode}>
                                            <td>{issued.documentNumber}</td>
                                            <td className="mono">{issued.accessToken}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </>
            )}

            <div className="card">
                <h2>Consolidar resultados</h2>
                <p className="page-subtitle">Genera los resultados a partir de los votos válidos registrados.</p>
                {!isConsolidatable && (
                    <p className="page-subtitle">Solo disponible cuando el proceso está en estado CLOSED.</p>
                )}
                <button type="button" onClick={handleConsolidate} disabled={!isConsolidatable}>
                    Consolidar resultados
                </button>
            </div>

            <div className="card">
                <h2>Padrón electoral ({voters.length})</h2>
                {voters.length === 0 && <div className="empty-state">No hay votantes registrados todavía.</div>}
                {voters.length > 0 && (
                    <table>
                        <thead>
                            <tr>
                                <th>Documento</th>
                                <th>Nombre</th>
                                <th>Estado</th>
                                <th>Token de acceso</th>
                            </tr>
                        </thead>
                        <tbody>
                            {voters.map((voter) => (
                                <tr key={voter.VOTER_CODE}>
                                    <td>{voter.DOCUMENT_TYPE} {voter.DOCUMENT_NUMBER}</td>
                                    <td>{voter.FULL_NAME}</td>
                                    <td>
                                        <span className={`badge ${voter.VOTE_STATUS === "VOTED" ? "badge-success" : "badge-warning"}`}>
                                            {voter.VOTE_STATUS}
                                        </span>
                                    </td>
                                    <td className="mono">{voter.ACCESS_TOKEN}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
