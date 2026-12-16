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
        <div style={{ display: "flex", minHeight: "100vh", background: "#f3f6fb", fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}>
            {/* Deep Navy Sidebar (#0a152e) */}
            {sidebarOpen && (
                <aside
                    style={{
                        width: 256,
                        background: "linear-gradient(180deg, #0a152e 0%, #0d1d40 100%)",
                        color: "#e2e8f0",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        padding: "20px 14px",
                        flexShrink: 0,
                    }}
                >
                    <div>
                        {/* Brand Logo */}
                        <Link
                            to="/dashboard"
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 11,
                                textDecoration: "none",
                                padding: "4px 10px 20px",
                                borderBottom: "1px solid rgba(255,255,255,0.08)",
                                marginBottom: 16,
                            }}
                        >
                            <div
                                style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: 10,
                                    background: "linear-gradient(135deg, #2563eb 0%, #38bdf8 100%)",
                                    display: "grid",
                                    placeItems: "center",
                                    color: "#fff",
                                    fontWeight: 800,
                                    fontSize: 18,
                                    boxShadow: "0 4px 12px rgba(37, 99, 235, 0.4)",
                                }}
                            >
                                D
                            </div>
                            <div style={{ lineHeight: 1.15 }}>
                                <div style={{ color: "#ffffff", fontWeight: 800, fontSize: 15, letterSpacing: "0.03em" }}>
                                    DUROZEN
                                </div>
                                <div style={{ color: "#38bdf8", fontWeight: 700, fontSize: 12, letterSpacing: "0.08em" }}>
                                    WORKPULSE
                                </div>
                            </div>
                        </Link>

                        {/* Primary Navigation */}
                        <nav style={{ display: "grid", gap: 4 }}>
                            {navItems.map((item) => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    style={({ isActive }) => ({
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        padding: "10px 14px",
                                        borderRadius: 10,
                                        textDecoration: "none",
                                        fontSize: 13.5,
                                        fontWeight: isActive ? 600 : 500,
                                        color: isActive ? "#ffffff" : "#cbd5e1",
                                        background: isActive
                                            ? "linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%)"
                                            : "transparent",
                                        boxShadow: isActive ? "0 4px 12px rgba(37, 99, 235, 0.35)" : "none",
                                    })}
                                >
                  <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 15, width: 18, textAlign: "center" }}>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                                </NavLink>
                            ))}

                            {/* Notifications Shortcut with Red Counter Pill */}
                            <Link
                                to="/dashboard"
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: "10px 14px",
                                    borderRadius: 10,
                                    textDecoration: "none",
                                    fontSize: 13.5,
                                    fontWeight: 500,
                                    color: "#cbd5e1",
                                }}
                            >
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 15, width: 18, textAlign: "center" }}>🔔</span>
                  <span>Notifications</span>
                </span>
                                {unreadCount > 0 && (
                                    <span
                                        style={{
                                            background: "#ef4444",
                                            color: "#fff",
                                            fontSize: 11,
                                            fontWeight: 700,
                                            padding: "1px 7px",
                                            borderRadius: 999,
                                        }}
                                    >
                    {unreadCount}
                  </span>
                                )}
                            </Link>
                        </nav>
                    </div>

                    {/* Bottom Plan Card & Tenant Footer */}
                    <div style={{ display: "grid", gap: 12 }}>
                        {user?.companyId && (
                            <div
                                style={{
                                    background: "rgba(255, 255, 255, 0.06)",
                                    border: "1px solid rgba(255, 255, 255, 0.1)",
                                    borderRadius: 12,
                                    padding: 14,
                                }}
                            >
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>
                    👑 {subscription?.planName || "Standard Plan"}
                  </span>
                                    <span
                                        style={{
                                            background: "#16a34a",
                                            color: "#fff",
                                            fontSize: 10,
                                            fontWeight: 700,
                                            padding: "2px 8px",
                                            borderRadius: 999,
                                        }}
                                    >
                    {subscription?.status || "Active"}
                  </span>
                                </div>
                                <div style={{ fontSize: 11.5, color: "#94a3b8", marginBottom: 10 }}>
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
                                            padding: "7px 10px",
                                            borderRadius: 8,
                                            background: "rgba(59, 130, 246, 0.25)",
                                            border: "1px solid rgba(96, 165, 250, 0.35)",
                                            color: "#e0f2fe",
                                            fontSize: 12,
                                            fontWeight: 600,
                                            textDecoration: "none",
                                        }}
                                    >
                                        View Details →
                                    </Link>
                                )}
                            </div>
                        )}

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                padding: "8px 10px",
                                borderTop: "1px solid rgba(255,255,255,0.08)",
                            }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                                <div
                                    style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 8,
                                        background: "rgba(255,255,255,0.12)",
                                        display: "grid",
                                        placeItems: "center",
                                        fontSize: 14,
                                    }}
                                >
                                    🏢
                                </div>
                                <div style={{ lineHeight: 1.2 }}>
                                    <div style={{ fontSize: 12.5, fontWeight: 600, color: "#fff" }}>
                                        {user?.companyId ? `Tenant #${user.companyId}` : "Platform Root"}
                                    </div>
                                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{primaryRole}</div>
                                </div>
                            </div>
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
                                Logout
                            </button>
                        </div>
                    </div>
                </aside>
            )}

            {/* Main Column: Top Bar + Page Content */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
                {/* Top White Utility Bar */}
                <header
                    style={{
                        height: 64,
                        background: "#ffffff",
                        borderBottom: "1px solid #e2e8f0",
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
                    {/* Left: Hamburger + Tenant Pill */}
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <button
                            onClick={() => setSidebarOpen((prev) => !prev)}
                            style={{
                                border: "1px solid #e2e8f0",
                                background: "#f8fafc",
                                borderRadius: 8,
                                width: 36,
                                height: 36,
                                cursor: "pointer",
                                fontSize: 16,
                                color: "#334155",
                            }}
                            title="Toggle Sidebar"
                        >
                            ☰
                        </button>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                padding: "6px 12px",
                                borderRadius: 8,
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                fontSize: 13.5,
                                fontWeight: 600,
                                color: "#0f172a",
                            }}
                        >
              <span
                  style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      background: "#dcfce7",
                      color: "#15803d",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 12,
                  }}
              >
                🏢
              </span>
                            <span>
                {user?.companyId ? `Workspace Tenant #${user.companyId}` : "Durozen Platform"}
              </span>
                        </div>
                    </div>

                    {/* Center: Search Bar */}
                    <form onSubmit={handleQuickSearch} style={{ flex: 1, maxWidth: 380 }}>
                        <div style={{ position: "relative" }}>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search employees, tasks, leaves, reports..."
                                style={{
                                    width: "100%",
                                    boxSizing: "border-box",
                                    padding: "8px 36px 8px 14px",
                                    borderRadius: 999,
                                    border: "1px solid #e2e8f0",
                                    background: "#f8fafc",
                                    fontSize: 13,
                                    color: "#0f172a",
                                    outline: "none",
                                }}
                            />
                            <span
                                style={{
                                    position: "absolute",
                                    right: 12,
                                    top: "50%",
                                    transform: "translateY(-50%)",
                                    color: "#64748b",
                                    fontSize: 13,
                                }}
                            >
                🔍
              </span>
                        </div>
                    </form>

                    {/* Right: Notification Bell + User Avatar */}
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <Link
                            to="/dashboard"
                            style={{
                                position: "relative",
                                width: 36,
                                height: 36,
                                borderRadius: 999,
                                border: "1px solid #e2e8f0",
                                background: "#f8fafc",
                                display: "grid",
                                placeItems: "center",
                                textDecoration: "none",
                                fontSize: 15,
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

                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div
                                style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: 999,
                                    background: "linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)",
                                    color: "#fff",
                                    display: "grid",
                                    placeItems: "center",
                                    fontWeight: 700,
                                    fontSize: 14,
                                }}
                            >
                                {displayName.charAt(0)}
                            </div>
                            <div style={{ lineHeight: 1.2, textAlign: "left" }}>
                                <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{displayName}</div>
                                <div style={{ fontSize: 11.5, color: "#64748b" }}>{primaryRole}</div>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page Body */}
                <main style={{ flex: 1, padding: "22px 26px", maxWidth: 1440, width: "100%", boxSizing: "border-box" }}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}