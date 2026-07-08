import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiRequest } from "../../api/client";
import type { ElectionResultRow } from "../../api/types";

export function AuditorResultsPage() {
    const { processCode } = useParams<{ processCode: string }>();
    const [results, setResults] = useState<ElectionResultRow[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!processCode) return;
        apiRequest<{ results: ElectionResultRow[] }>(`/auditor/processes/${processCode}/results`)
            .then((data) => setResults(data.results))
            .catch((err) => setError(err.message));
    }, [processCode]);

    return (
        <div>
            <h1>Resultados: {processCode}</h1>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="card">
                {results.length === 0 && <div className="empty-state">Este proceso aún no tiene resultados consolidados.</div>}
                {results.length > 0 && (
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
                )}
            </div>
        </div>
    );
}
