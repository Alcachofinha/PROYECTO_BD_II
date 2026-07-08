import { useEffect, useState } from "react";
import { apiRequest } from "../../api/client";
import type { AuditRow } from "../../api/types";
import { AuditTable } from "../../components/AuditTable";

export function PlatformAuditPage() {
    const [rows, setRows] = useState<AuditRow[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        apiRequest<{ auditRecords: AuditRow[] }>("/platform/audit")
            .then((data) => setRows(data.auditRecords))
            .catch((err) => setError(err.message));
    }, []);

    return (
        <div>
            <h1>Auditoría global</h1>
            <p className="page-subtitle">Últimas 50 operaciones registradas en todas las organizaciones.</p>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="card">
                <AuditTable rows={rows} />
            </div>
        </div>
    );
}
