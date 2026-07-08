import { useEffect, useState } from "react";
import { apiRequest, ApiError } from "../../api/client";
import type { OrganizationRow } from "../../api/types";

const STATUS_BADGE: Record<string, string> = {
    ACTIVE: "badge-success",
    INACTIVE: "badge-neutral",
    SUSPENDED: "badge-danger",
};

export function PlatformOrganizationsPage() {
    const [organizations, setOrganizations] = useState<OrganizationRow[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const [legalName, setLegalName] = useState("");
    const [taxIdentifier, setTaxIdentifier] = useState("");
    const [organizationType, setOrganizationType] = useState("");
    const [contactEmail, setContactEmail] = useState("");
    const [adminUsername, setAdminUsername] = useState("");
    const [adminPassword, setAdminPassword] = useState("");
    const [adminFullName, setAdminFullName] = useState("");
    const [adminEmail, setAdminEmail] = useState("");

    function loadOrganizations() {
        apiRequest<{ organizations: OrganizationRow[] }>("/platform/organizations")
            .then((data) => setOrganizations(data.organizations))
            .catch((err) => setError(err.message));
    }

    useEffect(loadOrganizations, []);

    async function handleCreate(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setMessage(null);

        if (!legalName || !taxIdentifier || !organizationType || !adminUsername || !adminPassword || !adminFullName || !adminEmail) {
            setError("Debe completar todos los campos obligatorios de la organización y su administrador.");
            return;
        }

        setSubmitting(true);
        try {
            await apiRequest("/platform/organizations", {
                method: "POST",
                body: {
                    legalName, taxIdentifier, organizationType, contactEmail,
                    adminUsername, adminPassword, adminFullName, adminEmail,
                },
            });
            setMessage(`Organización creada. Cuenta de administrador: ${adminUsername}`);
            setLegalName(""); setTaxIdentifier(""); setOrganizationType(""); setContactEmail("");
            setAdminUsername(""); setAdminPassword(""); setAdminFullName(""); setAdminEmail("");
            loadOrganizations();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo crear la organización.");
        } finally {
            setSubmitting(false);
        }
    }

    async function handleStatusChange(organizationId: number, status: string) {
        setError(null);
        setMessage(null);
        try {
            await apiRequest(`/platform/organizations/${organizationId}/status`, {
                method: "PATCH",
                body: { status },
            });
            setMessage("Estado actualizado.");
            loadOrganizations();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo actualizar el estado.");
        }
    }

    return (
        <div>
            <h1>Organizaciones</h1>
            <p className="page-subtitle">Alta controlada de organizaciones clientes y su primera cuenta de administrador.</p>

            {error && <div className="alert alert-error">{error}</div>}
            {message && <div className="alert alert-success">{message}</div>}

            <form onSubmit={handleCreate} className="card">
                <h2>Nueva organización</h2>
                <div className="inline-form">
                    <label>Razón social<input value={legalName} onChange={(e) => setLegalName(e.target.value)} /></label>
                    <label>RUC / identificador tributario<input value={taxIdentifier} onChange={(e) => setTaxIdentifier(e.target.value)} /></label>
                    <label>Tipo de organización<input value={organizationType} onChange={(e) => setOrganizationType(e.target.value)} placeholder="UNIVERSITY, SCHOOL, ..." /></label>
                </div>
                <label>Correo de contacto<input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} /></label>

                <h2 style={{ marginTop: 8 }}>Primer administrador (ORG_ADMIN)</h2>
                <div className="inline-form">
                    <label>Usuario<input value={adminUsername} onChange={(e) => setAdminUsername(e.target.value)} /></label>
                    <label>Contraseña<input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} /></label>
                </div>
                <div className="inline-form">
                    <label>Nombre completo<input value={adminFullName} onChange={(e) => setAdminFullName(e.target.value)} /></label>
                    <label>Correo<input value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} /></label>
                </div>
                <button type="submit" disabled={submitting}>{submitting ? "Creando..." : "Crear organización"}</button>
            </form>

            <div className="card">
                <h2>Organizaciones registradas</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Organización</th>
                            <th>Tipo</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {organizations.map((org) => (
                            <tr key={org.CLIENT_ORGANIZATION_ID}>
                                <td>{org.TRADE_NAME ?? org.LEGAL_NAME}</td>
                                <td>{org.ORGANIZATION_TYPE}</td>
                                <td><span className={`badge ${STATUS_BADGE[org.STATUS]}`}>{org.STATUS}</span></td>
                                <td>
                                    {org.STATUS !== "SUSPENDED" ? (
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            onClick={() => handleStatusChange(org.CLIENT_ORGANIZATION_ID, "SUSPENDED")}
                                        >
                                            Suspender
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            onClick={() => handleStatusChange(org.CLIENT_ORGANIZATION_ID, "ACTIVE")}
                                        >
                                            Reactivar
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
