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
        (t) =>
            (t.taskStatus || "").toUpperCase() === "IN_PROGRESS" ||
            ((t.progress ?? 0) > 0 && (t.progress ?? 0) < 100)
    ).length;

    const completedPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const inProgressPct = totalTasks > 0 ? Math.round((inProgressTasks / totalTasks) * 100) : 0;
    const pendingPct = Math.max(0, 100 - completedPct - inProgressPct);
    const activeProjectsCount = projectReports.length;

    return (
        <div style={{ display: "grid", gap: 20, color: "#0f172a", textAlign: "left" }}>
            {/* Top Welcome Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <div>
                    <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 800, color: "#0f172a" }}>
                        Overview — Welcome back, {greetingName}
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
                        Your command center — key workforce metrics at a glance.
                    </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                        style={{
                            padding: "6px 12px",
                            borderRadius: 999,
                            background: "#ffffff",
                            border: "1px solid #e5e7eb",
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#334155",
                        }}
                    >
                        {loading ? "Checking API..." : `API ${health?.status || "UP"} • DB ${health?.database || "CONNECTED"}`}
                    </span>
                    <Link to="/audit-logs" className="wp-btn-primary" style={{ textDecoration: "none" }}>
                        View Reports →
                    </Link>
                </div>
            </div>

            {/* 4 Clean KPI Cards — always 4 in 1 row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16 }}>
                <KpiMetricCard label="Total Employees" value={totalEmployees} badge="Active Roster" icon="👥" />
                <KpiMetricCard label="Attendance Rate" value={`${attendanceRate}%`} badge={`${presentToday} Present`} icon="📅" />
                <KpiMetricCard label="Active Tasks" value={totalTasks} badge={`${completedTasks} Done`} icon="✔" />
                <KpiMetricCard label="Active Projects" value={activeProjectsCount} badge={subscription?.planName || "Standard"} icon="📁" />
            </div>

            {/* Middle Row: Chart + Quick Actions */}
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.65fr) minmax(290px, 1fr)", gap: 18 }}>
                <div className="wp-card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                        <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Attendance Overview</h2>
                        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
                            {year}-{String(month).padStart(2, "0")}
                        </span>
                    </div>
                    <AttendanceTrendSvg monthlyAttendance={monthlyAttendance} totalEmployees={totalEmployees} presentToday={presentToday} />
                </div>

                <div className="wp-card">
                    <h2 style={{ margin: "0 0 14px", fontSize: 15.5, fontWeight: 700 }}>Quick Actions</h2>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                        <QuickTile to="/attendance" icon="📅" title="Mark Attendance" />
                        <QuickTile to="/tasks" icon="✔" title="Create Task" />
                        <QuickTile to="/tasks" icon="📁" title="Create Project" />
                        <QuickTile to="/attendance" icon="✈" title="Apply Leave" />
                    </div>
                </div>
            </div>

            {/* Bottom Row: 3 Equal Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 18 }}>
                <div className="wp-card" style={{ minWidth: 0 }}>
                    <h2 style={{ margin: "0 0 16px", fontSize: 15.5, fontWeight: 700 }}>Task & Project Progress</h2>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around", gap: 16 }}>
                        <DonutChart completedPct={completedPct} inProgressPct={inProgressPct} pendingPct={pendingPct} />
                        <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
                            <LegendRow color="#2563eb" label="Completed" value={`${completedPct}%`} />
                            <LegendRow color="#16a34a" label="In Progress" value={`${inProgressPct}%`} />
                            <LegendRow color="#94a3b8" label="Pending" value={`${pendingPct}%`} />
                        </div>
                    </div>
                </div>

                <div className="wp-card" style={{ minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                        <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Recent Activities</h2>
                        {hasRole("COMPANY_ADMIN", "SUPER_ADMIN") && (
                            <Link to="/audit-logs" style={{ fontSize: 12.5, color: "#452d5c", fontWeight: 600, textDecoration: "none" }}>
                                View All →
                            </Link>
                        )}
                    </div>
                    {auditLogs.length === 0 ? (
                        <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>No recent activity events yet.</p>
                    ) : (
                        <div style={{ display: "grid", gap: 12 }}>
                            {auditLogs.slice(0, 4).map((log, i) => (
                                <div key={log.id || i} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13 }}>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{log.action}</div>
                                        <div style={{ fontSize: 12, color: "#64748b", overflow: "hidden", textOverflow: "ellipsis" }}>
                                            {log.details || log.actorEmail}
                                        </div>
                                    </div>
                                    <span style={{ fontSize: 11.5, color: "#94a3b8", whiteSpace: "nowrap" }}>
                                        {log.createdAt ? new Date(log.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="wp-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minWidth: 0 }}>
                    <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                            <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Subscription Status</h2>
                            <span style={{ background: "#dcfce7", color: "#15803d", fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999 }}>
                                {subscription?.status || "Active"}
                            </span>
                        </div>
                        <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginBottom: 4 }}>
                            {subscription?.planName || "Standard Plan"}
                        </div>
                        <div style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>
                            {subscription?.endDate
                                ? `Valid till: ${new Date(subscription.endDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}`
                                : `Billing Cycle: ${subscription?.billingCycle || "MONTHLY"}`}
                        </div>
                    </div>
                    {hasRole("COMPANY_ADMIN", "SUPER_ADMIN") && (
                        <Link to="/billing" className="wp-btn-primary" style={{ textAlign: "center", textDecoration: "none" }}>
                            Manage Subscription →
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}

function KpiMetricCard({ label, value, badge, icon }) {
    return (
        <div className="wp-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", minWidth: 0 }}>
            <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    {label}
                </div>
                <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", margin: "6px 0 4px" }}>{value}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#a360d5" }}>{badge}</div>
            </div>
            <div style={{ width: 38, height: 38, borderRadius: 9, background: "#eff6ff", color: "#a360d5", display: "grid", placeItems: "center", fontSize: 17, flexShrink: 0 }}>
                {icon}
            </div>
        </div>
    );
}

function QuickTile({ to, icon, title }) {
    return (
        <Link
            to={to}
            style={{
                background: "#f8fafc",
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: "16px 12px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                textDecoration: "none",
                color: "#0f172a",
            }}
        >
            <div style={{ width: 36, height: 36, borderRadius: 9, background: "#a360d5", color: "#fff", display: "grid", placeItems: "center", fontSize: 16 }}>
                {icon}
            </div>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>{title}</span>
        </Link>
    );
}

function AttendanceTrendSvg({ monthlyAttendance, totalEmployees, presentToday }) {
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
    const width = 520, height = 165, padX = 34, padY = 20;
    const plotW = width - padX * 2, plotH = height - padY * 2;
    const toCoords = (vals) =>
        vals.map((v, i) => ({
            x: padX + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW),
            y: padY + plotH - (v / maxVal) * plotH,
        }));
    const presentPts = toCoords(points.map((p) => p.present));
    const absentPts = toCoords(points.map((p) => p.absent));
    const pathFrom = (pts) => pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");

    return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto", display: "block" }}>
            {[0, 0.5, 1].map((r, i) => {
                const y = padY + plotH - r * plotH;
                return (
                    <g key={i}>
                        <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                        <text x={8} y={y + 4} fontSize="10" fill="#94a3b8">{Math.round(r * maxVal)}</text>
                    </g>
                );
            })}
            <path d={pathFrom(presentPts)} fill="none" stroke="#2563eb" strokeWidth="2.5" />
            <path d={pathFrom(absentPts)} fill="none" stroke="#16a34a" strokeWidth="2.5" />
            {presentPts.map((pt, i) => (
                <g key={i}>
                    <circle cx={pt.x} cy={pt.y} r="4" fill="#fff" stroke="#2563eb" strokeWidth="2.5" />
                    <text x={pt.x} y={height - 3} textAnchor="middle" fontSize="10" fill="#64748b">{points[i].label}</text>
                </g>
            ))}
        </svg>
    );
}

function DonutChart({ completedPct, inProgressPct, pendingPct }) {
    const r = 44, c = 2 * Math.PI * r;
    const len1 = (completedPct / 100) * c;
    const len2 = (inProgressPct / 100) * c;
    const len3 = (pendingPct / 100) * c;
    return (
        <div style={{ position: "relative", width: 118, height: 118, flexShrink: 0 }}>
            <svg viewBox="0 0 118 118" style={{ width: 118, height: 118, transform: "rotate(-90deg)" }}>
                <circle cx="59" cy="59" r={r} fill="none" stroke="#e5e7eb" strokeWidth="14" />
                <circle cx="59" cy="59" r={r} fill="none" stroke="#2563eb" strokeWidth="14" strokeDasharray={`${len1} ${c}`} />
                <circle cx="59" cy="59" r={r} fill="none" stroke="#16a34a" strokeWidth="14" strokeDasharray={`${len2} ${c}`} strokeDashoffset={-len1} />
                <circle cx="59" cy="59" r={r} fill="none" stroke="#94a3b8" strokeWidth="14" strokeDasharray={`${len3} ${c}`} strokeDashoffset={-(len1 + len2)} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontWeight: 800, fontSize: 18 }}>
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
            <strong>{value}</strong>
        </div>
    );
}