import { Link, Outlet } from "react-router-dom";
import { SealMark } from "../components/SealMark";

export function AuthLayout() {
    return (
        <div>
            <nav className="public-nav">
                <Link to="/" className="brand">
                    <SealMark size={20} />
                    Sistema de Votación Electrónica
                </Link>
            </nav>
            <div className="public-main">
                <Outlet />
            </div>
        </div>
    );
}
