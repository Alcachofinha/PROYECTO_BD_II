import { useEffect, useState } from "react";
import { apiRequest, ApiError } from "../../api/client";
import type { ElectionRequest, ElectionType } from "../../api/types";

const STATUS_BADGE: Record<string, string> = {
    PENDING: "badge-warning",
    APPROVED: "badge-success",
    REJECTED: "badge-danger",
    CANCELLED: "badge-neutral",
};

export function OrgRequestsPage() {
    const [requests, setRequests] = useState<ElectionRequest[]>([]);
    const [electionTypes, setElectionTypes] = useState<ElectionType[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const [electionTypeId, setElectionTypeId] = useState("");
    const [requestTitle, setRequestTitle] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [estimatedVoterCount, setEstimatedVoterCount] = useState("");

    function loadData() {
        Promise.all([
            apiRequest<{ requests: ElectionRequest[] }>("/org/requests"),
            apiRequest<{ electionTypes: ElectionType[] }>("/org/election-types"),
        ])
            .then(([requestsData, typesData]) => {
                setRequests(requestsData.requests);
                setElectionTypes(typesData.electionTypes);
            })
            .catch((err) => setError(err.message));
    }

    useEffect(loadData, []);

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setMessage(null);

        if (!electionTypeId || !requestTitle || !startDate || !endDate) {
            setError("Debe completar tipo de elección, título y fechas.");
            return;
        }

        setSubmitting(true);
        try {
            const data = await apiRequest<{ message: string; requestCode: string }>("/org/requests", {
                method: "POST",
                body: {
                    electionTypeId: Number(electionTypeId),
                    requestTitle,
                    requestedStartDate: startDate,
                    requestedEndDate: endDate,
                    estimatedVoterCount: estimatedVoterCount ? Number(estimatedVoterCount) : null,
                },
            });
            setMessage(`${data.message} Código: ${data.requestCode}`);
            setRequestTitle("");
            setStartDate("");
            setEndDate("");
            setEstimatedVoterCount("");
            loadData();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo crear la solicitud.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div>
            <h1>Solicitudes de elección</h1>
            <p className="page-subtitle">
                Cree una solicitud de proceso electoral. Queda pendiente hasta que la plataforma la apruebe.
            </p>

            {error && <div className="alert alert-error">{error}</div>}
            {message && <div className="alert alert-success">{message}</div>}

            <form onSubmit={handleSubmit} className="card">
                <h2>Nueva solicitud</h2>
                <label>
                    Tipo de elección
                    <select value={electionTypeId} onChange={(e) => setElectionTypeId(e.target.value)}>
                        <option value="">Seleccione un tipo</option>
                        {electionTypes.map((type) => (
                            <option key={type.ELECTION_TYPE_ID} value={type.ELECTION_TYPE_ID}>
                                {type.TYPE_NAME}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    Título del proceso
                    <input value={requestTitle} onChange={(e) => setRequestTitle(e.target.value)} />
                </label>
                <div className="inline-form">
                    <label>
                        Fecha/hora de inicio solicitada
                        <input type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                    </label>
                    <label>
                        Fecha/hora de cierre solicitada
                        <input type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                    </label>
                </div>
                <label>
                    Cantidad estimada de votantes
                    <input
                        type="number"
                        min={1}
                        value={estimatedVoterCount}
                        onChange={(e) => setEstimatedVoterCount(e.target.value)}
                    />
                </label>
                <button type="submit" disabled={submitting}>
                    {submitting ? "Enviando..." : "Enviar solicitud"}
                </button>
            </form>

            <div className="card">
                <h2>Historial de solicitudes</h2>
                {requests.length === 0 && <div className="empty-state">Todavía no ha creado solicitudes.</div>}
                {requests.length > 0 && (
                    <table>
                        <thead>
                            <tr>
                                <th>Título</th>
                                <th>Tipo</th>
                                <th>Estado</th>
                                <th>Solicitado</th>
                            </tr>
                        </thead>
                        <tbody>
                            {requests.map((request) => (
                                <tr key={request.REQUEST_CODE}>
                                    <td>{request.REQUEST_TITLE}</td>
                                    <td>{request.TYPE_NAME}</td>
                                    <td><span className={`badge ${STATUS_BADGE[request.STATUS] ?? "badge-neutral"}`}>{request.STATUS}</span></td>
                                    <td>{new Date(request.REQUESTED_AT).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
