import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiRequest } from "../../api/client";
import type { ElectionResultRow } from "../../api/types";

interface ProcessSummary {
    PROCESS_NAME: string;
    TOTAL_REGISTERED_VOTERS: number;
    TOTAL_VOTES_CAST: number;
}

export function ResultsPage() {
    const { processCode } = useParams<{ processCode: string }>();
    const [summary, setSummary] = useState<ProcessSummary | null>(null);
    const [results, setResults] = useState<ElectionResultRow[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        if (!processCode) return;
        apiRequest<{ summary: ProcessSummary | null; results: ElectionResultRow[] }>(
            `/public/results/${processCode}`
        )
            .then((data) => {
                setSummary(data.summary);
                setResults(data.results);
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoaded(true));
    }, [processCode]);

    if (!loaded) {
        return <p>Cargando...</p>;
    }

    if (error || !summary) {
        return (
            <div>
                <h1>Resultados no disponibles</h1>
                <p className="page-subtitle">
                    {error ?? "Este proceso electoral aún no tiene resultados consolidados públicamente."}
                </p>
            </div>
        );
    }

    return (
        <div>
            <h1>{summary.PROCESS_NAME}</h1>
            <p className="page-subtitle">Resultados consolidados del proceso electoral.</p>

            <div className="card-grid">
                <div className="stat-tile">
                    <div className="stat-value">{summary.TOTAL_REGISTERED_VOTERS}</div>
                    <div className="stat-label">Votantes registrados</div>
                </div>
                <div className="stat-tile">
                    <div className="stat-value">{summary.TOTAL_VOTES_CAST}</div>
                    <div className="stat-label">Votos emitidos</div>
                </div>
            </div>

            {results.length > 0 ? (
                <div className="card">
                    <table>
                        <thead>
                            <tr>
                                <th>Alternativa</th>
                                <th>Votos</th>
                                <th>%</th>
                                <th>Puesto</th>
                            </tr>
                        </thead>
                        <tbody>
                            {results.map((row) => (
                                <tr key={row.ALTERNATIVE_NAME}>
                                    <td>
                                        {row.ALTERNATIVE_NAME}
                                        {row.IS_WINNER === "Y" && <span className="badge badge-success" style={{ marginLeft: 8 }}>Ganador</span>}
                                    </td>
                                    <td>{row.TOTAL_VOTES}</td>
                                    <td>{row.VOTE_PERCENTAGE}%</td>
                                    <td>{row.RESULT_RANK}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="empty-state">Este proceso aún no tiene resultados consolidados.</div>
            )}
        </div>
    );
}
