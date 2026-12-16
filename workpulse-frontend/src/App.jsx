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

function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("admin@abc.com");
    const [password, setPassword] = useState("");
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
            await login(email, password);
            navigate("/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Invalid email or password");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            style={{
                maxWidth: 400,
                margin: "80px auto",
                padding: 24,
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                background: "#ffffff",
                color: "#0f172a",
                fontFamily: "system-ui, sans-serif",
                textAlign: "left",
            }}
        >
            <h2 style={{ marginTop: 0 }}>Sign in to Durozen Workpulse</h2>
            <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
                <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    required
                    style={{ padding: 10, borderRadius: 6, border: "1px solid #cbd5e1" }}
                />
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    required
                    style={{ padding: 10, borderRadius: 6, border: "1px solid #cbd5e1" }}
                />
                <button
                    type="submit"
                    disabled={submitting}
                    style={{
                        padding: 10,
                        background: "#2563eb",
                        color: "#fff",
                        border: "none",
                        borderRadius: 6,
                        fontWeight: 600,
                        cursor: "pointer",
                    }}
                >
                    {submitting ? "Signing in..." : "Sign In"}
                </button>
                {error && (
                    <p style={{ color: "#dc2626", margin: 0, fontSize: 14 }}>{error}</p>
                )}
            </form>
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