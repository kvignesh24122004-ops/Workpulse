import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import api from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

export default function DashboardLayout() {
    const { user, hasRole, logout } = useAuth();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [subscription, setSubscription] = useState(null);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (!user?.companyId) return;
        Promise.all([
            api.get(`/subscriptions/company/${user.companyId}`).catch(() => null),
            api.get("/notifications/unread-count").catch(() => null),
        ]).then(([subRes, unreadRes]) => {
            setSubscription(subRes?.data || null);
            setUnreadCount(typeof unreadRes?.data === "number" ? unreadRes.data : 0);
        });
    }, [user]);

    const handleLogout = async () => {
        await logout();
        navigate("/login");
    };

    const handleQuickSearch = (e) => {
        e.preventDefault();
        const q = searchQuery.trim().toLowerCase();
        if (!q) return;
        if (q.includes("emp") || q.includes("shift")) navigate("/employees");
        else if (q.includes("att") || q.includes("leave") || q.includes("holiday")) navigate("/attendance");
        else if (q.includes("task") || q.includes("proj")) navigate("/tasks");
        else if (q.includes("bill") || q.includes("plan") || q.includes("inv")) navigate("/billing");
        else if (q.includes("audit") || q.includes("rep")) navigate("/audit-logs");
        else navigate("/dashboard");
    };

    const primaryRole =
        user?.roles?.find((r) => r.startsWith("ROLE_"))?.replace("ROLE_", "").replace("_", " ") ||
        "User";

    const displayName = user?.email
        ? user.email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
        : "Workspace User";

    const navItems = [
        { to: "/dashboard", label: "Dashboard", icon: "⌂", show: true },
        {
            to: "/super-admin",
            label: "Super Admin",
            icon: "⚡",
            show: hasRole("SUPER_ADMIN"),
        },
        {
            to: "/employees",
            label: "Employees",
            icon: "👥",
            show: hasRole("COMPANY_ADMIN", "HR_MANAGER", "TEAM_LEADER"),
        },
        { to: "/attendance", label: "Attendance & Leaves", icon: "📅", show: true },
        { to: "/tasks", label: "Tasks & Projects", icon: "☑", show: true },
        {
            to: "/billing",
            label: "Billing & Subscription",
            icon: "💳",
            show: hasRole("COMPANY_ADMIN", "SUPER_ADMIN"),
        },
        {
            to: "/audit-logs",
            label: "Reports & Audit Logs",
            icon: "📊",
            show: hasRole("COMPANY_ADMIN", "SUPER_ADMIN"),
        },
    ].filter((item) => item.show);

    return (
        <div
            style={{
                display: "flex",
                minHeight: "100vh",
                background: "#f3f4f6",
                fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
            }}
        >
            {/* Deep Navy Sidebar (#0a1628) */}
            <aside
                style={{
                    width: sidebarOpen ? 248 : 74,
                    background: "#0a1628",
                    color: "#e2e8f0",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: sidebarOpen ? "18px 14px" : "18px 10px",
                    flexShrink: 0,
                    transition: "width 0.18s ease",
                }}
            >
                <div>
                    {/* Brand Logo */}
                    <Link
                        to="/dashboard"
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: sidebarOpen ? "flex-start" : "center",
                            gap: 11,
                            textDecoration: "none",
                            padding: "4px 6px 18px",
                            borderBottom: "1px solid rgba(255,255,255,0.08)",
                            marginBottom: 14,
                        }}
                    >
                        <div
                            style={{
                                width: 34,
                                height: 34,
                                borderRadius: 9,
                                background: "#2563eb",
                                display: "grid",
                                placeItems: "center",
                                color: "#fff",
                                fontWeight: 800,
                                fontSize: 16,
                                flexShrink: 0,
                            }}
                        >
                            D
                        </div>
                        {sidebarOpen && (
                            <div style={{ lineHeight: 1.15 }}>
                                <div style={{ color: "#ffffff", fontWeight: 800, fontSize: 14.5, letterSpacing: "0.03em" }}>
                                    DUROZEN
                                </div>
                                <div style={{ color: "#60a5fa", fontWeight: 700, fontSize: 11, letterSpacing: "0.08em" }}>
                                    WORKPULSE
                                </div>
                            </div>
                        )}
                    </Link>

                    {/* Navigation */}
                    <nav style={{ display: "grid", gap: 4 }}>
                        {navItems.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                title={item.label}
                                style={({ isActive }) => ({
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: sidebarOpen ? "flex-start" : "center",
                                    gap: 10,
                                    padding: sidebarOpen ? "10px 12px" : "10px 0",
                                    borderRadius: 9,
                                    textDecoration: "none",
                                    fontSize: 13.5,
                                    fontWeight: isActive ? 600 : 500,
                                    color: isActive ? "#ffffff" : "#94a3b8",
                                    background: isActive ? "#2563eb" : "transparent",
                                    transition: "all 0.15s ease",
                                })}
                            >
                                <span style={{ fontSize: 15, width: 20, textAlign: "center" }}>{item.icon}</span>
                                {sidebarOpen && <span>{item.label}</span>}
                            </NavLink>
                        ))}
                    </nav>
                </div>

                {/* Bottom Plan Card & Tenant Footer */}
                <div style={{ display: "grid", gap: 10 }}>
                    {sidebarOpen && user?.companyId && (
                        <div
                            style={{
                                background: "rgba(255, 255, 255, 0.05)",
                                border: "1px solid rgba(255, 255, 255, 0.1)",
                                borderRadius: 10,
                                padding: 12,
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                                <span style={{ fontSize: 12.5, fontWeight: 700, color: "#fff" }}>
                                    {subscription?.planName || "Standard Plan"}
                                </span>
                                <span
                                    style={{
                                        background: "#16a34a",
                                        color: "#fff",
                                        fontSize: 10,
                                        fontWeight: 700,
                                        padding: "2px 7px",
                                        borderRadius: 999,
                                    }}
                                >
                                    {subscription?.status || "Active"}
                                </span>
                            </div>
                            <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 8 }}>
                                {subscription?.endDate
                                    ? `Valid till: ${new Date(subscription.endDate).toLocaleDateString("en-GB", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                    })}`
                                    : `Cycle: ${subscription?.billingCycle || "MONTHLY"}`}
                            </div>
                            {hasRole("COMPANY_ADMIN", "SUPER_ADMIN") && (
                                <Link
                                    to="/billing"
                                    style={{
                                        display: "block",
                                        textAlign: "center",
                                        padding: "6px 10px",
                                        borderRadius: 7,
                                        background: "rgba(37, 99, 235, 0.28)",
                                        border: "1px solid rgba(96, 165, 250, 0.35)",
                                        color: "#e0f2fe",
                                        fontSize: 11.5,
                                        fontWeight: 600,
                                        textDecoration: "none",
                                    }}
                                >
                                    Manage Plan →
                                </Link>
                            )}
                        </div>
                    )}

                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: sidebarOpen ? "space-between" : "center",
                            padding: "8px 6px",
                            borderTop: "1px solid rgba(255,255,255,0.08)",
                        }}
                    >
                        {sidebarOpen && (
                            <div style={{ lineHeight: 1.2 }}>
                                <div style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}>
                                    {user?.companyId ? `Tenant #${user.companyId}` : "Platform Root"}
                                </div>
                                <div style={{ fontSize: 11, color: "#94a3b8" }}>{primaryRole}</div>
                            </div>
                        )}
                        <button
                            onClick={handleLogout}
                            title="Sign out"
                            style={{
                                background: "rgba(239, 68, 68, 0.16)",
                                border: "1px solid rgba(239, 68, 68, 0.35)",
                                color: "#fca5a5",
                                borderRadius: 7,
                                padding: "5px 8px",
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: "pointer",
                            }}
                        >
                            {sidebarOpen ? "Logout" : "⏻"}
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Column */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
                {/* Crisp White Top Header Bar */}
                <header
                    style={{
                        height: 62,
                        background: "#ffffff",
                        borderBottom: "1px solid #e5e7eb",
                        padding: "0 24px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 16,
                        position: "sticky",
                        top: 0,
                        zIndex: 10,
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <button
                            onClick={() => setSidebarOpen((prev) => !prev)}
                            style={{
                                border: "1px solid #e5e7eb",
                                background: "#ffffff",
                                borderRadius: 8,
                                width: 34,
                                height: 34,
                                cursor: "pointer",
                                fontSize: 15,
                                color: "#334155",
                            }}
                            title="Toggle Sidebar"
                        >
                            ☰
                        </button>

                        <form onSubmit={handleQuickSearch} style={{ width: 320, maxWidth: "45vw" }}>
                            <div style={{ position: "relative" }}>
                                <span
                                    style={{
                                        position: "absolute",
                                        left: 11,
                                        top: "50%",
                                        transform: "translateY(-50%)",
                                        color: "#94a3b8",
                                        fontSize: 13,
                                    }}
                                >
                                    🔍
                                </span>
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search employees, tasks, reports..."
                                    className="wp-input"
                                    style={{
                                        width: "100%",
                                        paddingLeft: 32,
                                        background: "#f8fafc",
                                        borderColor: "#e5e7eb",
                                    }}
                                />
                            </div>
                        </form>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <Link
                            to="/dashboard"
                            style={{
                                position: "relative",
                                width: 34,
                                height: 34,
                                borderRadius: 999,
                                border: "1px solid #e5e7eb",
                                background: "#ffffff",
                                display: "grid",
                                placeItems: "center",
                                textDecoration: "none",
                                fontSize: 14,
                            }}
                            title="Notifications"
                        >
                            🔔
                            {unreadCount > 0 && (
                                <span
                                    style={{
                                        position: "absolute",
                                        top: -3,
                                        right: -3,
                                        background: "#ef4444",
                                        color: "#fff",
                                        fontSize: 10,
                                        fontWeight: 700,
                                        padding: "1px 5px",
                                        borderRadius: 999,
                                    }}
                                >
                                    {unreadCount}
                                </span>
                            )}
                        </Link>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 9,
                                padding: "4px 10px 4px 4px",
                                borderRadius: 999,
                                border: "1px solid #e5e7eb",
                                background: "#f8fafc",
                            }}
                        >
                            <div
                                style={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: 999,
                                    background: "#2563eb",
                                    color: "#fff",
                                    display: "grid",
                                    placeItems: "center",
                                    fontWeight: 700,
                                    fontSize: 12.5,
                                }}
                            >
                                {displayName.charAt(0)}
                            </div>
                            <div style={{ lineHeight: 1.15, textAlign: "left" }}>
                                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#0f172a" }}>{displayName}</div>
                                <div style={{ fontSize: 10.5, color: "#64748b" }}>{primaryRole}</div>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page Body */}
                <main style={{ flex: 1, padding: "22px 26px", maxWidth: 1440, width: "100%", margin: "0 auto" }}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}