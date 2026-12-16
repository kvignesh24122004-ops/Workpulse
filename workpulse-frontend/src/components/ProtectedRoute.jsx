import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ allowedRoles, children }) {
    const { user, loading, hasRole } = useAuth();

    if (loading) {
        return <div style={{ padding: 32 }}>Loading session...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && allowedRoles.length > 0 && !hasRole(...allowedRoles)) {
        return (
            <div style={{ padding: 32, color: "#b91c1c" }}>
                <h3>Access Denied (403)</h3>
                <p>Your role does not have permission to view this page.</p>
            </div>
        );
    }

    return children;
}