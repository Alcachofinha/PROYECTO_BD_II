import { Link, Outlet } from "react-router-dom";
import { SealMark } from "../components/SealMark";

export function PublicLayout() {
    return (
        <div>
            <nav className="public-nav">
                <Link to="/" className="brand">
                    <SealMark size={20} />
                    Sistema de Votación Electrónica
                </Link>
                <Link to="/login">Iniciar sesión</Link>
            </nav>
            <div className="public-main">
                <Outlet />
            </div>
        </div>
    );
}
