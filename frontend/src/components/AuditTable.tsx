import type { AuditRow } from "../api/types";

export function AuditTable({ rows }: { rows: AuditRow[] }) {
    if (rows.length === 0) {
        return <div className="empty-state">No hay registros de auditoría todavía.</div>;
    }

    return (
        <table>
            <thead>
                <tr>
                    <th>Fecha</th>
                    <th>Usuario</th>
                    <th>Tabla</th>
                    <th>Operación</th>
                    <th>Detalle</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={row.AUDIT_RECORD_ID}>
                        <td>{new Date(row.OPERATION_TIMESTAMP).toLocaleString()}</td>
                        <td>{row.USERNAME ?? <em>votante</em>}</td>
                        <td>{row.AFFECTED_TABLE_NAME}</td>
                        <td><span className="badge badge-neutral">{row.OPERATION_TYPE}</span></td>
                        <td>{row.NEW_VALUE ?? "—"}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
