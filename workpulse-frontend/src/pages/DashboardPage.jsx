import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

export default function DashboardPage() {
    const { user, hasRole } = useAuth();
    const [health, setHealth] = useState(null);
    const [subscription, setSubscription] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [dailyAttendance, setDailyAttendance] = useState([]);
    const [monthlyAttendance, setMonthlyAttendance] = useState([]);
    const [taskReports, setTaskReports] = useState([]);
    const [projectReports, setProjectReports] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    useEffect(() => {
        const loadDashboard = async () => {
            setLoading(true);
            try {
                const canSeeAdmin = hasRole("COMPANY_ADMIN", "SUPER_ADMIN");
                const canSeeHr = hasRole("COMPANY_ADMIN", "HR_MANAGER", "TEAM_LEADER");

                const [
                    healthRes,
                    subRes,
                    empRes,
                    dailyAttRes,
                    monthlyAttRes,
                    taskRes,
                    projRes,
                    auditRes,
                ] = await Promise.all([
                    api.get("/health").catch(() => null),
                    user?.companyId
                        ? api.get(`/subscriptions/company/${user.companyId}`).catch(() => null)
                        : Promise.resolve(null),
                    canSeeHr ? api.get("/employees").catch(() => null) : Promise.resolve(null),
                    user?.companyId
                        ? api.get(`/reports/attendance/daily?date=${todayStr}`).catch(() => null)
                        : Promise.resolve(null),
                    user?.companyId
                        ? api.get(`/reports/attendance/monthly?year=${year}&month=${month}`).catch(() => null)
                        : Promise.resolve(null),
                    user?.companyId ? api.get("/reports/tasks").catch(() => null) : Promise.resolve(null),
                    user?.companyId ? api.get("/reports/projects").catch(() => null) : Promise.resolve(null),
                    canSeeAdmin ? api.get("/audit-logs").catch(() => null) : Promise.resolve(null),
                ]);

                setHealth(healthRes?.data || null);
                setSubscription(subRes?.data || null);
                setEmployees(Array.isArray(empRes?.data) ? empRes.data : []);
                setDailyAttendance(Array.isArray(dailyAttRes?.data) ? dailyAttRes.data : []);
                setMonthlyAttendance(Array.isArray(monthlyAttRes?.data) ? monthlyAttRes.data : []);
                setTaskReports(Array.isArray(taskRes?.data) ? taskRes.data : []);
                setProjectReports(Array.isArray(projRes?.data) ? projRes.data : []);
                setAuditLogs(Array.isArray(auditRes?.data) ? auditRes.data.slice(0, 5) : []);
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, [user]);

    const greetingName = user?.email
        ? user.email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
        : "Admin";

    const totalEmployees = employees.length || dailyAttendance.length;
    const presentToday = dailyAttendance.filter(
        (r) => r.attendanceStatus === "PRESENT" || r.clockIn != null
    ).length;
    const attendanceRate =
        totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0;

    const totalTasks = taskReports.length;
    const completedTasks = taskReports.filter(
        (t) => (t.taskStatus || "").toUpperCase() === "COMPLETED" || t.progress === 100
    ).length;
    const inProgressTasks = taskReports.filter(
        (t) => (t.taskStatus || "").toUpperCase() === "IN_PROGRESS" || ((t.progress ?? 0) > 0 && (t.progress ?? 0) < 100)
    ).length;
    const pendingTasks = Math.max(0, totalTasks - completedTasks - inProgressTasks);

    const completedPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const inProgressPct = totalTasks > 0 ? Math.round((inProgressTasks / totalTasks) * 100) : 0;
    const pendingPct = Math.max(0, 100 - completedPct - inProgressPct);

    const activeProjectsCount = projectReports.length;

    return (
        <div style={{ display: "grid", gap: 20, color: "#0f172a", textAlign: "left" }}>
            {/* 1. Cobalt Gradient Welcome Hero Banner */}
            <div
                style={{
                    borderRadius: 16,
                    padding: "26px 32px",
                    background: "linear-gradient(115deg, #0b2463 0%, #1d4ed8 55%, #0284c7 100%)",
                    color: "#ffffff",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 20,
                    boxShadow: "0 10px 25px -5px rgba(29, 78, 216, 0.28)",
                    position: "relative",
                    overflow: "hidden",
                }}
            >
                <div style={{ display: "flex", gap: 16, alignItems: "stretch", zIndex: 1 }}>
                    <div style={{ width: 4, borderRadius: 999, background: "#38bdf8" }} />
                    <div>
                        <div
                            style={{
                                fontSize: 11.5,
                                fontWeight: 700,
                                letterSpacing: "0.1em",
                                color: "#bae6fd",
                                marginBottom: 4,
                            }}
                        >
                            WELCOME BACK,
                        </div>
                        <h1 style={{ margin: "0 0 6px", fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em" }}>
                            {greetingName}!
                        </h1>
                        <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "#e0f2fe" }}>
                            Manage your team, track productivity and grow together with DUROZEN WORKPULSE.
                        </p>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                            <Link
                                to="/audit-logs"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 6,
                                    padding: "8px 18px",
                                    borderRadius: 999,
                                    background: "#ffffff",
                                    color: "#0f172a",
                                    fontWeight: 700,
                                    fontSize: 13,
                                    textDecoration: "none",
                                }}
                            >
                                View Reports →
                            </Link>
                            <span
                                style={{
                                    padding: "6px 12px",
                                    borderRadius: 999,
                                    background: "rgba(255, 255, 255, 0.14)",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    color: "#e0f2fe",
                                }}
                            >
                {loading
                    ? "Checking API..."
                    : `API ${health?.status || "UP"} • DB ${health?.database || "CONNECTED"}`}
              </span>
                        </div>
                    </div>
                </div>

                {/* Right Tagline */}
                <div
                    style={{
                        textAlign: "right",
                        zIndex: 1,
                        padding: "8px 12px",
                    }}
                >
                    <div
                        style={{
                            fontStyle: "italic",
                            fontWeight: 700,
                            fontSize: 19,
                            color: "#ffffff",
                            lineHeight: 1.3,
                        }}
                    >
                        Work Smart...
                        <br />
                        Grow Together...
                    </div>
                    <div
                        style={{
                            height: 3,
                            width: 120,
                            marginLeft: "auto",
                            marginTop: 6,
                            borderRadius: 999,
                            background: "linear-gradient(90deg, #f59e0b, #fbbf24)",
                        }}
                    />
                </div>
            </div>

            {/* 2. Four Pastel-Icon KPI Cards with Sparkline Wave */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 16,
                }}
            >
                <SparkKpiCard
                    icon="👥"
                    iconBg="#dbeafe"
                    iconColor="#2563eb"
                    value={totalEmployees}
                    label="Total Employees"
                    badge="Active Roster"
                    strokeColor="#3b82f6"
                    fillColor="rgba(59, 130, 246, 0.12)"
                />
                <SparkKpiCard
                    icon="📅"
                    iconBg="#dcfce7"
                    iconColor="#16a34a"
                    value={`${attendanceRate}%`}
                    label="Attendance Rate"
                    badge={`${presentToday} Present`}
                    strokeColor="#22c55e"
                    fillColor="rgba(34, 197, 94, 0.12)"
                />
                <SparkKpiCard
                    icon="✔"
                    iconBg="#ede9fe"
                    iconColor="#7c3aed"
                    value={totalTasks}
                    label="Active Tasks"
                    badge={`${completedTasks} Done`}
                    strokeColor="#8b5cf6"
                    fillColor="rgba(139, 92, 246, 0.12)"
                />
                <SparkKpiCard
                    icon="📁"
                    iconBg="#ffedd5"
                    iconColor="#ea580c"
                    value={activeProjectsCount}
                    label="Active Projects"
                    badge={subscription?.planName || "Standard"}
                    strokeColor="#f97316"
                    fillColor="rgba(249, 115, 22, 0.12)"
                />
            </div>

            {/* 3. Middle Row: Attendance Overview Chart (Left) + 2x2 Quick Actions (Right) */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1.65fr) minmax(290px, 1fr)",
                    gap: 18,
                }}
            >
                {/* Attendance Overview Line Chart */}
                <div style={cardStyle}>
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: 10,
                            marginBottom: 14,
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ color: "#2563eb", fontSize: 16 }}>📊</span>
                            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Attendance Overview</h2>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 12 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#2563eb" }} />
                Present
              </span>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#f97316" }} />
                Absent / Late
              </span>
                            <span
                                style={{
                                    padding: "4px 10px",
                                    borderRadius: 8,
                                    border: "1px solid #e2e8f0",
                                    background: "#f8fafc",
                                    color: "#475569",
                                    fontWeight: 600,
                                }}
                            >
                {year}-{String(month).padStart(2, "0")}
              </span>
                        </div>
                    </div>

                    <AttendanceTrendSvg monthlyAttendance={monthlyAttendance} totalEmployees={totalEmployees} presentToday={presentToday} />
                </div>

                {/* Quick Actions 2x2 Tile Grid */}
                <div style={cardStyle}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                        <span style={{ color: "#2563eb", fontSize: 16 }}>⚡</span>
                        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Quick Actions</h2>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                        <QuickTile
                            to="/attendance"
                            bg="#eff6ff"
                            iconBg="#2563eb"
                            icon="📅"
                            title="Mark Attendance"
                        />
                        <QuickTile
                            to="/tasks"
                            bg="#f0fdf4"
                            iconBg="#16a34a"
                            icon="✔"
                            title="Create Task"
                        />
                        <QuickTile
                            to="/tasks"
                            bg="#f5f3ff"
                            iconBg="#7c3aed"
                            icon="📁"
                            title="Create Project"
                        />
                        <QuickTile
                            to="/attendance"
                            bg="#fff7ed"
                            iconBg="#f97316"
                            icon="✈"
                            title="Apply Leave"
                        />
                    </div>
                </div>
            </div>

            {/* 4. Bottom Row: Project Progress Donut + Recent Activities + Subscription Status */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
                    gap: 18,
                }}
            >
                {/* Project Progress Donut */}
                <div style={cardStyle}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                        <span style={{ color: "#2563eb", fontSize: 16 }}>📈</span>
                        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Task & Project Progress</h2>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around", gap: 16 }}>
                        <DonutChart
                            completedPct={completedPct}
                            inProgressPct={inProgressPct}
                            pendingPct={pendingPct}
                        />
                        <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
                            <LegendRow color="#16a34a" label="Completed" value={`${completedPct}%`} />
                            <LegendRow color="#f97316" label="In Progress" value={`${inProgressPct}%`} />
                            <LegendRow color="#94a3b8" label="Pending" value={`${pendingPct}%`} />
                        </div>
                    </div>
                </div>

                {/* Recent Activities (Audit Logs) */}
                <div style={cardStyle}>
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 14,
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ color: "#2563eb", fontSize: 16 }}>🕒</span>
                            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Recent Activities</h2>
                        </div>
                        {hasRole("COMPANY_ADMIN", "SUPER_ADMIN") && (
                            <Link
                                to="/audit-logs"
                                style={{ fontSize: 12.5, color: "#2563eb", fontWeight: 600, textDecoration: "none" }}
                            >
                                View All →
                            </Link>
                        )}
                    </div>

                    {auditLogs.length === 0 ? (
                        <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                            No recent activity events recorded yet.
                        </p>
                    ) : (
                        <div style={{ display: "grid", gap: 12 }}>
                            {auditLogs.slice(0, 4).map((log, i) => (
                                <div
                                    key={log.id || i}
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "flex-start",
                                        gap: 10,
                                        fontSize: 13,
                                    }}
                                >
                                    <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                    <span
                        style={{
                            width: 22,
                            height: 22,
                            borderRadius: 999,
                            background: "#eff6ff",
                            color: "#2563eb",
                            display: "grid",
                            placeItems: "center",
                            fontSize: 11,
                            fontWeight: 700,
                            flexShrink: 0,
                        }}
                    >
                      ✓
                    </span>
                                        <div>
                                            <div style={{ fontWeight: 600, color: "#0f172a" }}>{log.action}</div>
                                            <div style={{ fontSize: 12, color: "#64748b" }}>
                                                {log.details || log.actorEmail}
                                            </div>
                                        </div>
                                    </div>
                                    <span style={{ fontSize: 11.5, color: "#94a3b8", whiteSpace: "nowrap" }}>
                    {log.createdAt
                        ? new Date(log.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                        })
                        : ""}
                  </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Subscription Status Card */}
                <div
                    style={{
                        ...cardStyle,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        background: "linear-gradient(145deg, #ffffff 60%, #fef9c3 100%)",
                    }}
                >
                    <div>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: 12,
                            }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{ fontSize: 18 }}>👑</span>
                                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Subscription Status</h2>
                            </div>
                            <span
                                style={{
                                    background: "#dcfce7",
                                    color: "#15803d",
                                    fontSize: 11,
                                    fontWeight: 700,
                                    padding: "3px 10px",
                                    borderRadius: 999,
                                }}
                            >
                {subscription?.status || "Active"}
              </span>
                        </div>

                        <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginBottom: 4 }}>
                            {subscription?.planName || "Standard Plan"}
                        </div>
                        <div style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>
                            {subscription?.endDate
                                ? `Valid till: ${new Date(subscription.endDate).toLocaleDateString("en-GB", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                })}`
                                : `Billing Cycle: ${subscription?.billingCycle || "MONTHLY"}`}
                        </div>
                    </div>

                    {hasRole("COMPANY_ADMIN", "SUPER_ADMIN") && (
                        <Link
                            to="/billing"
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 6,
                                padding: "10px 16px",
                                borderRadius: 10,
                                background: "linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%)",
                                color: "#ffffff",
                                fontSize: 13,
                                fontWeight: 700,
                                textDecoration: "none",
                                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
                            }}
                        >
                            Manage Subscription →
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}

/* ==================== SUB-COMPONENTS & SVG CHARTS ==================== */

function SparkKpiCard({ icon, iconBg, iconColor, value, label, badge, strokeColor, fillColor }) {
    return (
        <div
            style={{
                ...cardStyle,
                padding: "18px 20px 0",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
            }}
        >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div
                        style={{
                            width: 46,
                            height: 46,
                            borderRadius: 12,
                            background: iconBg,
                            color: iconColor,
                            display: "grid",
                            placeItems: "center",
                            fontSize: 20,
                            fontWeight: 700,
                        }}
                    >
                        {icon}
                    </div>
                    <div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", lineHeight: 1.1 }}>
                            {value}
                        </div>
                        <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 3 }}>{label}</div>
                    </div>
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "#16a34a" }}>{badge}</span>
            </div>

            {/* Subtle Decorative Sparkline */}
            <svg viewBox="0 0 220 34" style={{ width: "calc(100% + 40px)", marginLeft: -20, marginTop: 10, display: "block" }}>
                <path
                    d="M0,26 Q35,14 70,22 T140,14 T220,18 L220,34 L0,34 Z"
                    fill={fillColor}
                />
                <path
                    d="M0,26 Q35,14 70,22 T140,14 T220,18"
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="2"
                />
            </svg>
        </div>
    );
}

function QuickTile({ to, bg, iconBg, icon, title }) {
    return (
        <Link
            to={to}
            style={{
                background: bg,
                borderRadius: 12,
                padding: "16px 12px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                textDecoration: "none",
                textAlign: "center",
            }}
        >
            <div
                style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: iconBg,
                    color: "#ffffff",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 17,
                }}
            >
                {icon}
            </div>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#1e293b" }}>{title}</span>
        </Link>
    );
}

function AttendanceTrendSvg({ monthlyAttendance, totalEmployees, presentToday }) {
    // Build 7 data points from monthly employee records or fall back to current snapshot
    const points =
        monthlyAttendance.length > 0
            ? monthlyAttendance.slice(0, 7).map((m, idx) => ({
                label: m.employeeName?.split(" ")[0] || `Emp ${idx + 1}`,
                present: m.presentDays ?? 0,
                absent: m.absentDays ?? 0,
            }))
            : [
                { label: "Mon", present: presentToday, absent: Math.max(0, totalEmployees - presentToday) },
                { label: "Tue", present: presentToday, absent: Math.max(0, totalEmployees - presentToday) },
                { label: "Wed", present: presentToday, absent: Math.max(0, totalEmployees - presentToday) },
                { label: "Thu", present: presentToday, absent: Math.max(0, totalEmployees - presentToday) },
                { label: "Fri", present: presentToday, absent: Math.max(0, totalEmployees - presentToday) },
            ];

    const maxVal = Math.max(5, ...points.map((p) => Math.max(p.present, p.absent)));
    const width = 520;
    const height = 165;
    const padX = 34;
    const padY = 20;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;

    const toCoords = (vals) =>
        vals.map((v, i) => {
            const x = padX + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
            const y = padY + plotH - (v / maxVal) * plotH;
            return { x, y };
        });

    const presentPts = toCoords(points.map((p) => p.present));
    const absentPts = toCoords(points.map((p) => p.absent));

    const pathFrom = (pts) =>
        pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");

    return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto", display: "block" }}>
            {[0, 0.5, 1].map((ratio, idx) => {
                const y = padY + plotH - ratio * plotH;
                return (
                    <g key={idx}>
                        <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                        <text x={8} y={y + 4} fontSize="10" fill="#94a3b8">
                            {Math.round(ratio * maxVal)}
                        </text>
                    </g>
                );
            })}

            <path d={pathFrom(presentPts)} fill="none" stroke="#2563eb" strokeWidth="2.5" />
            <path d={pathFrom(absentPts)} fill="none" stroke="#f97316" strokeWidth="2.5" />

            {presentPts.map((pt, i) => (
                <g key={i}>
                    <circle cx={pt.x} cy={pt.y} r="4" fill="#ffffff" stroke="#2563eb" strokeWidth="2.5" />
                    <circle
                        cx={absentPts[i].x}
                        cy={absentPts[i].y}
                        r="4"
                        fill="#ffffff"
                        stroke="#f97316"
                        strokeWidth="2.5"
                    />
                    <text x={pt.x} y={height - 3} textAnchor="middle" fontSize="10" fill="#64748b">
                        {points[i].label}
                    </text>
                </g>
            ))}
        </svg>
    );
}

function DonutChart({ completedPct, inProgressPct, pendingPct }) {
    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    const completedLen = (completedPct / 100) * circumference;
    const inProgressLen = (inProgressPct / 100) * circumference;
    const pendingLen = (pendingPct / 100) * circumference;

    return (
        <div style={{ position: "relative", width: 118, height: 118 }}>
            <svg viewBox="0 0 118 118" style={{ width: 118, height: 118, transform: "rotate(-90deg)" }}>
                <circle cx="59" cy="59" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="14" />
                <circle
                    cx="59"
                    cy="59"
                    r={radius}
                    fill="none"
                    stroke="#16a34a"
                    strokeWidth="14"
                    strokeDasharray={`${completedLen} ${circumference}`}
                />
                <circle
                    cx="59"
                    cy="59"
                    r={radius}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="14"
                    strokeDasharray={`${inProgressLen} ${circumference}`}
                    strokeDashoffset={-completedLen}
                />
                <circle
                    cx="59"
                    cy="59"
                    r={radius}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="14"
                    strokeDasharray={`${pendingLen} ${circumference}`}
                    strokeDashoffset={-(completedLen + inProgressLen)}
                />
            </svg>
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 800,
                    fontSize: 18,
                    color: "#0f172a",
                }}
            >
                {completedPct}%
            </div>
        </div>
    );
}

function LegendRow({ color, label, value }) {
    return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#475569" }}>
        <span style={{ width: 9, height: 9, borderRadius: "50%", background: color }} />
          {label}
      </span>
            <strong style={{ color: "#0f172a" }}>{value}</strong>
        </div>
    );
}

const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
    textAlign: "left",
};