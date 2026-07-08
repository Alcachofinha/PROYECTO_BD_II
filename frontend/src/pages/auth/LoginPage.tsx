import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { ApiError } from "../../api/client";

const ROLE_HOME: Record<string, string> = {
    ORG_ADMIN: "/empresa",
    AUDITOR: "/auditor",
    PLATFORM_ADMIN: "/plataforma",
};

export function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const user = await login(username, password);
            navigate(ROLE_HOME[user.roleCode] ?? "/");
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo iniciar sesión.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{ maxWidth: 380, margin: "60px auto" }}>
            <h1>Iniciar sesión</h1>
            <p className="page-subtitle">Acceso para administradores de organización, auditores y plataforma.</p>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit} className="card">
                <label>
                    Usuario
                    <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
                </label>
                <label>
                    Contraseña
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                </label>
                <button type="submit" disabled={loading}>
                    {loading ? "Ingresando..." : "Ingresar"}
                </button>
            </form>
        </div>
    );
}
