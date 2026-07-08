import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";
import type { RoleCode } from "../api/types";

export function RequireRole({ roles }: { roles: RoleCode[] }) {
    const { user } = useAuth();

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!roles.includes(user.roleCode)) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}
