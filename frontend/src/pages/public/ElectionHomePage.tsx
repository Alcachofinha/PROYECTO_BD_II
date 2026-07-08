import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../../api/client";
import type { ElectionProcessSummary } from "../../api/types";

const STATUS_LABELS: Record<string, string> = {
    ACTIVE: "Activo",
    CLOSED: "Cerrado",
};

export function ElectionHomePage() {
    const { processCode } = useParams<{ processCode: string }>();
    const [process, setProcess] = useState<ElectionProcessSummary | null>(null);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        if (!processCode) return;
        apiRequest<{ process: ElectionProcessSummary }>(`/public/processes/${processCode}/summary`)
            .then((data) => setProcess(data.process))
            .catch(() => setNotFound(true));
    }, [processCode]);

    if (notFound) {
        return (
            <div>
                <h1>Proceso no disponible</h1>
                <p className="page-subtitle">
                    Este enlace no corresponde a un proceso electoral disponible públicamente. Verifique el enlace
                    entregado por su organización.
                </p>
            </div>
        );
    }

    if (!process) {
        return <p>Cargando...</p>;
    }

    const isActive = process.STATUS === "ACTIVE";
    const isClosed = process.STATUS === "CLOSED";

    return (
        <div>
            <h1>{process.PROCESS_NAME}</h1>
            <p className="page-subtitle">
                <span className={`badge ${isActive ? "badge-success" : "badge-neutral"}`}>
                    {STATUS_LABELS[process.STATUS] ?? process.STATUS}
                </span>
            </p>
            <p>
                Inicio: {new Date(process.START_TIMESTAMP).toLocaleString()}
                <br />
                Cierre: {new Date(process.END_TIMESTAMP).toLocaleString()}
            </p>

            <div className="card-grid">
                {isActive && (
                    <Link to={`/votar/${process.PROCESS_CODE}`} className="card">
                        <h2>Votar</h2>
                        <p>Emita su voto con su documento de identidad y token de acceso.</p>
                    </Link>
                )}
                <Link to={`/verificar/${process.PROCESS_CODE}`} className="card">
                    <h2>Verificar participación</h2>
                    <p>Confirme si su voto quedó registrado.</p>
                </Link>
                {isClosed && (
                    <Link to={`/resultados/${process.PROCESS_CODE}`} className="card">
                        <h2>Resultados</h2>
                        <p>Consulte los resultados consolidados.</p>
                    </Link>
                )}
            </div>
        </div>
    );
}
