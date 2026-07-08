import { useState } from "react";
import { useParams } from "react-router-dom";
import { apiRequest, ApiError } from "../../api/client";
import type { VerifyResult } from "../../api/types";

const STATUS_BADGE: Record<VerifyResult["status"], string> = {
    NOT_FOUND: "badge-danger",
    NOT_AUTHORIZED: "badge-danger",
    VOTED: "badge-success",
    PENDING: "badge-warning",
};

export function VerifyPage() {
    const { processCode } = useParams<{ processCode: string }>();
    const [voterIdentifier, setVoterIdentifier] = useState("");
    const [result, setResult] = useState<VerifyResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setResult(null);

        if (!processCode || !voterIdentifier) {
            setError("Debe ingresar su identificador.");
            return;
        }

        setLoading(true);
        try {
            const data = await apiRequest<VerifyResult>("/public/verify", {
                method: "POST",
                body: { processCode, voterIdentifier },
            });
            setResult(data);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo verificar la participación.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div>
            <h1>Verificar participación</h1>
            <p className="page-subtitle">Consulte si su voto quedó registrado, sin revelar por quién votó.</p>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit} className="card">
                <label>
                    Su identificador
                    <input value={voterIdentifier} onChange={(e) => setVoterIdentifier(e.target.value)} autoFocus />
                </label>

                <button type="submit" disabled={loading}>
                    {loading ? "Consultando..." : "Verificar"}
                </button>
            </form>

            {result && (
                <div className="card">
                    <span className={`badge ${STATUS_BADGE[result.status]}`}>{result.title}</span>
                    <p style={{ marginTop: 12 }}>{result.message}</p>
                    {result.PROCESS_NAME && <p><strong>Proceso:</strong> {result.PROCESS_NAME}</p>}
                </div>
            )}
        </div>
    );
}
