import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import DashboardLayout from "./components/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AttendanceLeavesPage from "./pages/AttendanceLeavesPage";
import AuditLogsPage from "./pages/AuditLogsPage";
import BillingPage from "./pages/BillingPage";
import DashboardPage from "./pages/DashboardPage";
import EmployeesPage from "./pages/EmployeesPage";
import SuperAdminPage from "./pages/SuperAdminPage";
import TasksProjectsPage from "./pages/TasksProjectsPage";
import "./styles/workpulseTheme.css";

function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("admin@abc.com");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            await login(email.trim(), password);
            navigate("/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Invalid email or password");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="wp-login-page">
            <div className="wp-login-card">
                {/* Left Brand Panel (Soft Cream + Lavender/Beige Tone) */}
                <div className="wp-login-brand">
                    <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                        <div
                            style={{
                                width: 38,
                                height: 38,
                                borderRadius: 11,
                                background: "linear-gradient(135deg, #6b7bff 0%, #5060f0 100%)",
                                color: "#ffffff",
                                display: "grid",
                                placeItems: "center",
                                fontWeight: 800,
                                fontSize: 18,
                                boxShadow: "0 6px 14px rgba(91, 108, 249, 0.28)",
                            }}
                        >
                            D
                        </div>
                        <span style={{ fontWeight: 700, fontSize: 17, color: "#0f172a", letterSpacing: "0.01em" }}>
                            Durozen Workpulse
                        </span>
                    </div>

                    <div>
                        <h1
                            style={{
                                margin: "0 0 12px",
                                fontSize: 38,
                                fontWeight: 800,
                                lineHeight: 1.12,
                                color: "#0f172a",
                                letterSpacing: "-0.02em",
                            }}
                        >
                            Welcome Back!
                        </h1>
                        <p style={{ margin: 0, fontSize: 14.5, color: "#64748b", lineHeight: 1.6 }}>
                            Access your corporate workspace, manage attendance, track projects, and review live analytics.
                        </p>
                    </div>

                    <div style={{ fontSize: 12.5, color: "#64748b" }}>
                        © {new Date().getFullYear()} Durozen Workpulse
                    </div>
                </div>

                {/* Right Crisp White Form Panel */}
                <div className="wp-login-form-panel">
                    <div style={{ marginBottom: 24, textAlign: "center" }}>
                        <h2 style={{ margin: "0 0 6px", fontSize: 26, fontWeight: 800, color: "#0f172a" }}>
                            Login
                        </h2>
                        <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
                            Enter your details to access your account.
                        </p>
                    </div>

                    {error && (
                        <div
                            style={{
                                background: "#fef2f2",
                                border: "1px solid #fecaca",
                                color: "#b91c1c",
                                padding: "10px 12px",
                                borderRadius: 10,
                                fontSize: 13,
                                marginBottom: 16,
                            }}
                        >
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: "grid", gap: 16 }}>
                        <div>
                            <label
                                style={{
                                    display: "block",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    color: "#334155",
                                    marginBottom: 6,
                                }}
                            >
                                Email
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your mail address"
                                required
                                className="wp-input"
                                style={{ width: "100%" }}
                            />
                        </div>

                        <div>
                            <label
                                style={{
                                    display: "block",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    color: "#334155",
                                    marginBottom: 6,
                                }}
                            >
                                Password
                            </label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter password"
                                required
                                className="wp-input"
                                style={{ width: "100%" }}
                            />
                        </div>

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                fontSize: 12.5,
                            }}
                        >
                            <label
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 7,
                                    color: "#475569",
                                    cursor: "pointer",
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                />
                                Remember me
                            </label>
                            <span style={{ color: "#452d5c", fontWeight: 600, cursor: "pointer" }}>
                                Forgot password?
                            </span>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="wp-btn-primary"
                            style={{ width: "100%", padding: "12px 16px", fontSize: 14.5 }}
                        >
                            {submitting ? "Signing in..." : "Log in"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />

                    <Route
                        element={
                            <ProtectedRoute>
                                <DashboardLayout />
                            </ProtectedRoute>
                        }
                    >
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route
                            path="/super-admin"
                            element={
                                <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
                                    <SuperAdminPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/employees"
                            element={
                                <ProtectedRoute
                                    allowedRoles={["COMPANY_ADMIN", "HR_MANAGER", "TEAM_LEADER"]}
                                >
                                    <EmployeesPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route path="/attendance" element={<AttendanceLeavesPage />} />
                        <Route path="/tasks" element={<TasksProjectsPage />} />
                        <Route
                            path="/billing"
                            element={
                                <ProtectedRoute allowedRoles={["COMPANY_ADMIN", "SUPER_ADMIN"]}>
                                    <BillingPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/audit-logs"
                            element={
                                <ProtectedRoute allowedRoles={["COMPANY_ADMIN", "SUPER_ADMIN"]}>
                                    <AuditLogsPage />
                                </ProtectedRoute>
                            }
                        />
                    </Route>

                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}