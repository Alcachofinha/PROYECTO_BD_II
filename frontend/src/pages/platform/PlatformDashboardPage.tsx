import { useEffect, useState } from "react";
import { apiRequest } from "../../api/client";

interface DashboardSummary {
    TOTAL_ORGANIZATIONS: number;
    PENDING_REQUESTS: number;
    TOTAL_PROCESSES: number;
    TOTAL_VOTES: number;
}

export function PlatformDashboardPage() {
    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        apiRequest<{ summary: DashboardSummary }>("/platform/dashboard")
            .then((data) => setSummary(data.summary))
            .catch((err) => setError(err.message));
    }, []);

    return (
        <div>
            <h1>Panel de plataforma</h1>
            <p className="page-subtitle">Vista global de todas las organizaciones del sistema.</p>

            {error && <div className="alert alert-error">{error}</div>}

            {summary && (
                <div className="card-grid">
                    <div className="stat-tile"><div className="stat-value">{summary.TOTAL_ORGANIZATIONS}</div><div className="stat-label">Organizaciones</div></div>
                    <div className="stat-tile"><div className="stat-value">{summary.PENDING_REQUESTS}</div><div className="stat-label">Solicitudes pendientes</div></div>
                    <div className="stat-tile"><div className="stat-value">{summary.TOTAL_PROCESSES}</div><div className="stat-label">Procesos electorales</div></div>
                    <div className="stat-tile"><div className="stat-value">{summary.TOTAL_VOTES}</div><div className="stat-label">Votos emitidos</div></div>
                </div>
            )}
        </div>
    );
}
