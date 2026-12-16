import { createContext, useContext, useEffect, useState } from "react";
import api, { refreshCsrfToken } from "../api/axiosClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api
            .get("/auth/me")
            .then((res) => setUser(res.data))
            .catch(() => setUser(null))
            .finally(() => setLoading(false));
    }, []);

    const login = async (email, password) => {
        await refreshCsrfToken();

        const params = new URLSearchParams();
        params.append("email", email);
        params.append("password", password);

        await api.post("/auth/login", params, {
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
        });

        // Session rotation on login creates a new CSRF token; refresh it
        await refreshCsrfToken();
        const meRes = await api.get("/auth/me");
        setUser(meRes.data);
        return meRes.data;
    };

    const logout = async () => {
        try {
            await api.post("/auth/logout");
        } finally {
            setUser(null);
        }
    };

    const hasRole = (...allowedRoles) => {
        if (!user?.roles) return false;
        return allowedRoles.some((role) => {
            const normalized = role.startsWith("ROLE_") ? role : `ROLE_${role}`;
            return user.roles.includes(normalized);
        });
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, hasRole }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}