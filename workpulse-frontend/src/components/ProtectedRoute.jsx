import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ allowedRoles, children }) {
    const { user, loading, hasRole } = useAuth();

    if (loading) {
        return <div style={{ padding: 32, color: "#64748b", fontSize: 14 }}>Loading session...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && allowedRoles.length > 0 && !hasRole(...allowedRoles)) {
        return (
            <div className="wp-card" style={{ margin: 32, color: "#b91c1c", borderColor: "#fecaca", background: "#fef2f2" }}>
                <h3 style={{ margin: "0 0 6px" }}>Access Denied (403)</h3>
                <p style={{ margin: 0, fontSize: 13.5 }}>Your role does not have permission to view this page.</p>
            </div>
        );
    }

    return children;
}