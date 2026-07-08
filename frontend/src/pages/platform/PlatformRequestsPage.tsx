import { useEffect, useState } from "react";
import { apiRequest, ApiError } from "../../api/client";
import type { ElectionRequest } from "../../api/types";

const STATUS_BADGE: Record<string, string> = {
    PENDING: "badge-warning",
    APPROVED: "badge-success",
    REJECTED: "badge-danger",
    CANCELLED: "badge-neutral",
};

export function PlatformRequestsPage() {
    const [requests, setRequests] = useState<ElectionRequest[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [onlyPending, setOnlyPending] = useState(true);

    function loadRequests() {
        const path = onlyPending ? "/platform/requests?status=PENDING" : "/platform/requests";
        apiRequest<{ requests: ElectionRequest[] }>(path)
            .then((data) => setRequests(data.requests))
            .catch((err) => setError(err.message));
    }

    useEffect(loadRequests, [onlyPending]);

    async function handleApprove(requestCode: string) {
        setError(null);
        setMessage(null);
        try {
            const data = await apiRequest<{ message: string; processCode: string }>(
                `/platform/requests/${requestCode}/approve`,
                { method: "POST" }
            );
            setMessage(`${data.message} Proceso: ${data.processCode}`);
            loadRequests();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo aprobar la solicitud.");
        }
    }

    async function handleReject(requestCode: string) {
        setError(null);
        setMessage(null);
        try {
            const data = await apiRequest<{ message: string }>(`/platform/requests/${requestCode}/reject`, {
                method: "POST",
            });
            setMessage(data.message);
            loadRequests();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo rechazar la solicitud.");
        }
    }

    return (
        <div>
            <h1>Solicitudes de elección</h1>
            <p className="page-subtitle">Apruebe o rechace las solicitudes creadas por las organizaciones.</p>

            {error && <div className="alert alert-error">{error}</div>}
            {message && <div className="alert alert-success">{message}</div>}

            <label style={{ marginBottom: 16 }}>
                <input
                    type="checkbox"
                    checked={onlyPending}
                    onChange={(e) => setOnlyPending(e.target.checked)}
                    style={{ width: "auto", marginRight: 8 }}
                />
                Mostrar solo pendientes
            </label>

            <div className="card">
                {requests.length === 0 && <div className="empty-state">No hay solicitudes para mostrar.</div>}
                {requests.length > 0 && (
                    <table>
                        <thead>
                            <tr>
                                <th>Organización</th>
                                <th>Título</th>
                                <th>Tipo</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {requests.map((request) => (
                                <tr key={request.REQUEST_CODE}>
                                    <td>{request.ORGANIZATION_NAME}</td>
                                    <td>{request.REQUEST_TITLE}</td>
                                    <td>{request.TYPE_NAME}</td>
                                    <td><span className={`badge ${STATUS_BADGE[request.STATUS] ?? "badge-neutral"}`}>{request.STATUS}</span></td>
                                    <td>
                                        {request.STATUS === "PENDING" && (
                                            <div style={{ display: "flex", gap: 8 }}>
                                                <button type="button" onClick={() => handleApprove(request.REQUEST_CODE)}>Aprobar</button>
                                                <button type="button" className="btn-danger" onClick={() => handleReject(request.REQUEST_CODE)}>Rechazar</button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
