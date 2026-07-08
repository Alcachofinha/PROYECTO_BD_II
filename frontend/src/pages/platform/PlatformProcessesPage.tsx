import { useEffect, useState } from "react";
import { apiRequest } from "../../api/client";
import type { ElectionProcessSummary } from "../../api/types";

export function PlatformProcessesPage() {
    const [processes, setProcesses] = useState<ElectionProcessSummary[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        apiRequest<{ processes: ElectionProcessSummary[] }>("/platform/processes")
            .then((data) => setProcesses(data.processes))
            .catch((err) => setError(err.message));
    }, []);

    return (
        <div>
            <h1>Procesos electorales (todas las organizaciones)</h1>
            <p className="page-subtitle">Vista global de todos los procesos de la plataforma.</p>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="card">
                {processes.length === 0 && <div className="empty-state">No hay procesos electorales todavía.</div>}
                {processes.length > 0 && (
                    <table>
                        <thead>
                            <tr>
                                <th>Organización</th>
                                <th>Proceso</th>
                                <th>Estado</th>
                                <th>Inicio</th>
                                <th>Cierre</th>
                            </tr>
                        </thead>
                        <tbody>
                            {processes.map((process) => (
                                <tr key={process.PROCESS_CODE}>
                                    <td>{process.ORGANIZATION_NAME}</td>
                                    <td>{process.PROCESS_NAME}</td>
                                    <td><span className="badge badge-neutral">{process.STATUS}</span></td>
                                    <td>{new Date(process.START_TIMESTAMP).toLocaleString()}</td>
                                    <td>{new Date(process.END_TIMESTAMP).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
