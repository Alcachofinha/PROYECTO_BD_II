import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../api/client";
import type { ElectionProcessSummary } from "../../api/types";

interface DashboardSummary {
    TOTAL_REQUESTS: number;
    TOTAL_PROCESSES: number;
    TOTAL_CANDIDATES: number;
    TOTAL_VOTES: number;
}

export function OrgDashboardPage() {
    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [processes, setProcesses] = useState<ElectionProcessSummary[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        Promise.all([
            apiRequest<{ summary: DashboardSummary }>("/org/dashboard"),
            apiRequest<{ processes: ElectionProcessSummary[] }>("/org/processes"),
        ])
            .then(([dashboardData, processesData]) => {
                setSummary(dashboardData.summary);
                setProcesses(processesData.processes);
            })
            .catch((err) => setError(err.message));
    }, []);

    return (
        <div>
            <h1>Panel de mi organización</h1>
            <p className="page-subtitle">Resumen de solicitudes, procesos y votos de su organización.</p>

            {error && <div className="alert alert-error">{error}</div>}

            {summary && (
                <div className="card-grid">
                    <div className="stat-tile">
                        <div className="stat-value">{summary.TOTAL_REQUESTS}</div>
                        <div className="stat-label">Solicitudes</div>
                    </div>
                    <div className="stat-tile">
                        <div className="stat-value">{summary.TOTAL_PROCESSES}</div>
                        <div className="stat-label">Procesos electorales</div>
                    </div>
                    <div className="stat-tile">
                        <div className="stat-value">{summary.TOTAL_CANDIDATES}</div>
                        <div className="stat-label">Candidatos</div>
                    </div>
                    <div className="stat-tile">
                        <div className="stat-value">{summary.TOTAL_VOTES}</div>
                        <div className="stat-label">Votos emitidos</div>
                    </div>
                </div>
            )}

            <div className="card">
                <h2>Procesos electorales</h2>
                {processes.length === 0 && <div className="empty-state">Todavía no tiene procesos electorales.</div>}
                {processes.length > 0 && (
                    <table>
                        <thead>
                            <tr>
                                <th>Proceso</th>
                                <th>Estado</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {processes.map((process) => (
                                <tr key={process.PROCESS_CODE}>
                                    <td>{process.PROCESS_NAME}</td>
                                    <td><span className="badge badge-neutral">{process.STATUS}</span></td>
                                    <td><Link to={`/empresa/procesos/${process.PROCESS_CODE}`}>Gestionar</Link></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
