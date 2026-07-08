import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../api/client";
import type { ElectionProcessSummary } from "../../api/types";

export function AuditorProcessesPage() {
    const [processes, setProcesses] = useState<ElectionProcessSummary[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        apiRequest<{ processes: ElectionProcessSummary[] }>("/auditor/processes")
            .then((data) => setProcesses(data.processes))
            .catch((err) => setError(err.message));
    }, []);

    return (
        <div>
            <h1>Procesos de mi organización</h1>
            <p className="page-subtitle">Vista de solo lectura de los procesos electorales de su organización.</p>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="card">
                {processes.length === 0 && <div className="empty-state">No hay procesos electorales todavía.</div>}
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
                                    <td><Link to={`/auditor/procesos/${process.PROCESS_CODE}`}>Ver resultados</Link></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
