import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { SealMark } from "../components/SealMark";

export interface NavItem {
    to: string;
    label: string;
    end?: boolean;
}

export function DashboardLayout({ title, navItems }: { title: string; navItems: NavItem[] }) {
    const { user, logout } = useAuth();

    return (
        <div className="app-shell">
            <aside className="sidebar">
                <div className="sidebar-title">
                    <span className="seal-mark"><SealMark /></span>
                    <span>
                        {title}
                        <small>{user?.fullName}</small>
                    </span>
                </div>

                {navItems.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) => (isActive ? "active" : "")}
                    >
                        {item.label}
                    </NavLink>
                ))}

                <button type="button" className="nav-link logout-link" onClick={logout}>
                    Cerrar sesión
                </button>
            </aside>

            <main className="main-content">
                <Outlet />
            </main>
        </div>
    );
}
