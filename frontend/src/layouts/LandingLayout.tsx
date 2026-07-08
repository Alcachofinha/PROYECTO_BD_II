import { Link, Outlet } from "react-router-dom";
import { SealMark } from "../components/SealMark";

export function LandingLayout() {
    return (
        <div>
            <nav className="public-nav landing-nav">
                <Link to="/" className="brand">
                    <SealMark size={20} />
                    Sistema de Votación Electrónica
                </Link>
                <a href="#como-funciona">Cómo funciona</a>
                <Link to="/login">Iniciar sesión</Link>
            </nav>
            <Outlet />
        </div>
    );
}
