import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            await login(email.trim(), password);
            navigate("/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Invalid email or password.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "#f3f4f6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 20,
                fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
            }}
        >
            <div
                style={{
                    width: "100%",
                    maxWidth: 960,
                    minHeight: 540,
                    background: "#ffffff",
                    borderRadius: 16,
                    overflow: "hidden",
                    display: "grid",
                    gridTemplateColumns: "minmax(280px, 0.95fr) minmax(320px, 1.05fr)",
                    boxShadow: "0 20px 45px -12px rgba(10, 22, 40, 0.16)",
                    border: "1px solid #e5e7eb",
                }}
            >
                {/* Left Deep Navy Brand Panel */}
                <div
                    style={{
                        background:
                            "radial-gradient(circle at 80% 85%, rgba(37, 99, 235, 0.35), transparent 55%), linear-gradient(160deg, #0a1628 0%, #0f2242 100%)",
                        color: "#ffffff",
                        padding: "44px 38px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div
                            style={{
                                width: 34,
                                height: 34,
                                borderRadius: 9,
                                background: "#a360d5",
                                display: "grid",
                                placeItems: "center",
                                fontWeight: 800,
                                fontSize: 16,
                            }}
                        >
                            D
                        </div>
                        <span style={{ fontWeight: 700, fontSize: 16, letterSpacing: "0.02em" }}>
                            Durozen Workpulse
                        </span>
                    </div>

                    <div>
                        <h1 style={{ margin: "0 0 12px", fontSize: 36, fontWeight: 800, lineHeight: 1.15 }}>
                            Welcome Back!
                        </h1>
                        <p style={{ margin: 0, fontSize: 14, color: "#cbd5e1", lineHeight: 1.6 }}>
                            Access your corporate workspace, manage attendance, track projects, and review live analytics.
                        </p>
                    </div>

                    <div style={{ fontSize: 12, color: "#64748b" }}>
                        © {new Date().getFullYear()} Durozen Workpulse
                    </div>
                </div>

                {/* Right Crisp White Form Panel */}
                <div
                    style={{
                        padding: "48px 46px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                    }}
                >
                    <div style={{ marginBottom: 26, textAlign: "center" }}>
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
                                borderRadius: 8,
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
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your mail address"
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
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter password"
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
                            <label style={{ display: "flex", alignItems: "center", gap: 7, color: "#475569", cursor: "pointer" }}>
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                />
                                Remember me
                            </label>
                            <span style={{ color: "#a360d5", fontWeight: 600, cursor: "pointer" }}>
                                Forgot password?
                            </span>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="wp-btn-primary"
                            style={{ width: "100%", padding: "11px 16px", fontSize: 14 }}
                        >
                            {submitting ? "Signing in..." : "Log in"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}