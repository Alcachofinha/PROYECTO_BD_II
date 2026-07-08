import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiRequest, ApiError } from "../../api/client";
import type { AlternativeOption, ProcessDetail, VoteReceipt } from "../../api/types";

export function VotePage() {
    const { processCode } = useParams<{ processCode: string }>();
    const [processInfo, setProcessInfo] = useState<ProcessDetail | null>(null);
    const [alternatives, setAlternatives] = useState<AlternativeOption[]>([]);
    const [notFound, setNotFound] = useState(false);

    const [voterIdentifier, setVoterIdentifier] = useState("");
    const [accessToken, setAccessToken] = useState("");
    const [selectedAlternative, setSelectedAlternative] = useState("");

    const [error, setError] = useState<string | null>(null);
    const [receipt, setReceipt] = useState<VoteReceipt | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!processCode) return;
        apiRequest<{ process: ProcessDetail; alternatives: AlternativeOption[] }>(
            `/public/processes/${processCode}`
        )
            .then((data) => {
                setProcessInfo(data.process);
                setAlternatives(data.alternatives);
            })
            .catch(() => setNotFound(true));
    }, [processCode]);

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setReceipt(null);

        if (!processCode || !voterIdentifier || !accessToken || !selectedAlternative) {
            setError("Debe ingresar su identificador y token, y elegir una alternativa.");
            return;
        }

        const [alternativeType, alternativeCode] = selectedAlternative.split("|");

        setSubmitting(true);
        try {
            const data = await apiRequest<{ message: string; receipt: VoteReceipt }>("/public/vote", {
                method: "POST",
                body: {
                    processCode,
                    voterIdentifier,
                    accessToken,
                    alternativeType,
                    alternativeCode,
                },
            });
            setReceipt(data.receipt);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo registrar el voto.");
        } finally {
            setSubmitting(false);
        }
    }

    if (notFound) {
        return (
            <div>
                <h1>Votación no disponible</h1>
                <p className="page-subtitle">
                    Este enlace no corresponde a un proceso electoral activo. Verifique el enlace entregado por su
                    organización.
                </p>
            </div>
        );
    }

    if (receipt) {
        return (
            <div style={{ textAlign: "center" }}>
                <h1>Voto registrado</h1>
                <p className="page-subtitle" style={{ margin: "0 auto 8px" }}>
                    Su participación quedó registrada. Guarde esta constancia.
                </p>

                <div className="stamp">
                    <span className="stamp-label">Voto<br />registrado</span>
                    <span className="stamp-code">{receipt.VOTE_RECEIPT_CODE}</span>
                </div>

                <div className="card" style={{ textAlign: "left", maxWidth: 420, margin: "0 auto" }}>
                    <p><strong>Código de constancia:</strong> <span className="mono">{receipt.VOTE_RECEIPT_CODE}</span></p>
                    <p><strong>Fecha:</strong> {new Date(receipt.VOTE_TIMESTAMP).toLocaleString()}</p>
                </div>
            </div>
        );
    }

    if (!processInfo) {
        return <p>Cargando...</p>;
    }

    return (
        <div>
            <h1>{processInfo.PROCESS_NAME}</h1>
            <p className="page-subtitle">Ingrese su identificador y token de acceso, y elija su alternativa.</p>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit} className="card">
                <label>
                    Su DNI, código de estudiante, empleado o socio
                    <input
                        value={voterIdentifier}
                        onChange={(e) => setVoterIdentifier(e.target.value)}
                        placeholder="Ej. 70000002"
                    />
                </label>

                <label>
                    Token de acceso
                    <input
                        value={accessToken}
                        onChange={(e) => setAccessToken(e.target.value)}
                        placeholder="Entregado por su organización, ej. AB12-CD34"
                    />
                </label>

                <label>
                    Alternativa
                    <select
                        value={selectedAlternative}
                        onChange={(e) => setSelectedAlternative(e.target.value)}
                    >
                        <option value="">Seleccione una alternativa</option>
                        {alternatives.map((alt) => (
                            <option
                                key={alt.ALTERNATIVE_CODE}
                                value={`${alt.ALTERNATIVE_TYPE}|${alt.ALTERNATIVE_CODE}`}
                            >
                                {alt.ALTERNATIVE_NAME}
                            </option>
                        ))}
                    </select>
                </label>

                <button type="submit" disabled={submitting}>
                    {submitting ? "Registrando..." : "Registrar voto"}
                </button>
            </form>
        </div>
    );
}
