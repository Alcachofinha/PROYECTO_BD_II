import { createContext, useContext, useState, type ReactNode } from "react";
import { apiRequest } from "../api/client";
import type { AuthUser } from "../api/types";

interface LoginResponse {
    token: string;
    user: AuthUser;
}

interface AuthContextValue {
    user: AuthUser | null;
    isLoading: boolean;
    login: (username: string, password: string) => Promise<AuthUser>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = "bd_voting_token";
const USER_KEY = "bd_voting_user";

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(() => {
        const stored = localStorage.getItem(USER_KEY);
        return stored ? (JSON.parse(stored) as AuthUser) : null;
    });
    const [isLoading, setIsLoading] = useState(false);

    async function login(username: string, password: string): Promise<AuthUser> {
        setIsLoading(true);
        try {
            const data = await apiRequest<LoginResponse>("/auth/login", {
                method: "POST",
                body: { username, password },
            });

            localStorage.setItem(TOKEN_KEY, data.token);
            localStorage.setItem(USER_KEY, JSON.stringify(data.user));
            setUser(data.user);
            return data.user;
        } finally {
            setIsLoading(false);
        }
    }

    function logout() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setUser(null);
    }

    return (
        <AuthContext.Provider value={{ user, isLoading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth debe usarse dentro de un AuthProvider");
    }
    return context;
}
