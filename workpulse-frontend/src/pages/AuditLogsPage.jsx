import { useEffect, useState } from "react";
import api from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

export default function AuditLogsPage() {
    const { user, hasRole } = useAuth();
    const [activeTab, setActiveTab] = useState("audit");

    // --- Audit Logs State ---
    const [logs, setLogs] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [actionFilter, setActionFilter] = useState("ALL");
    const [loadingLogs, setLoadingLogs] = useState(true);

    // --- Reports & Export State ---
    const todayStr = new Date().toISOString().slice(0, 10);
    const [reportType, setReportType] = useState("daily-attendance");
    const [date, setDate] = useState(todayStr);
    const [year, setYear] = useState(() => new Date().getFullYear());
    const [month, setMonth] = useState(() => new Date().getMonth() + 1);
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setDate(1);
        return d.toISOString().slice(0, 10);
    });
    const [endDate, setEndDate] = useState(todayStr);
    const [reportRows, setReportRows] = useState([]);
    const [loadingReport, setLoadingReport] = useState(false);

    const [error, setError] = useState("");

    const isSuperAdmin = hasRole("SUPER_ADMIN");

    const loadLogs = async () => {
        setLoadingLogs(true);
        setError("");
        try {
            const res = await api.get("/audit-logs");
            setLogs(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load audit logs");
        } finally {
            setLoadingLogs(false);
        }
    };

    useEffect(() => {
        loadLogs();
    }, []);

    const loadReportPreview = async () => {
        if (!user?.companyId) return;
        setLoadingReport(true);
        setError("");
        try {
            let url = "";
            switch (reportType) {
                case "daily-attendance":
                    url = `/reports/attendance/daily?date=${encodeURIComponent(date)}`;
                    break;
                case "monthly-attendance":
                    url = `/reports/attendance/monthly?year=${year}&month=${month}`;
                    break;
                case "working-hours":
                    url = `/reports/working-hours?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;
                    break;
                case "leaves":
                    url = "/reports/leaves";
                    break;
                case "teams":
                    url = "/reports/teams";
                    break;
                default:
                    url = `/reports/attendance/daily?date=${encodeURIComponent(date)}`;
            }
            const res = await api.get(url);
            setReportRows(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            setReportRows([]);
            setError(err.response?.data?.message || "Failed to load report preview");
        } finally {
            setLoadingReport(false);
        }
    };

    useEffect(() => {
        if (activeTab === "reports" && user?.companyId) {
            loadReportPreview();
        }
    }, [activeTab, reportType]);

    const handleExportReport = async (format) => {
        setError("");
        try {
            const params = new URLSearchParams({ format });
            if (reportType === "daily-attendance") {
                params.append("date", date);
            } else if (reportType === "monthly-attendance") {
                params.append("year", String(year));
                params.append("month", String(month));
            } else if (reportType === "working-hours") {
                params.append("startDate", startDate);
                params.append("endDate", endDate);
            }

            const res = await api.get(`/reports/export/${reportType}?${params.toString()}`, {
                responseType: "blob",
            });
            const ext = format === "excel" ? "xlsx" : "pdf";
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `workpulse-${reportType}.${ext}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Export failed. Verify your subscription plan includes PDF/Excel report exports."
            );
        }
    };

    const uniqueActions = Array.from(new Set(logs.map((l) => l.action).filter(Boolean)));
    const successCount = logs.filter((l) => (l.status || "").toUpperCase() === "SUCCESS").length;
    const failedCount = logs.filter((l) => (l.status || "").toUpperCase() === "FAILED").length;

    const filteredLogs = logs.filter((log) => {
        const matchesStatus =
            statusFilter === "ALL" || (log.status || "").toUpperCase() === statusFilter;
        const matchesAction = actionFilter === "ALL" || log.action === actionFilter;
        const q = search.trim().toLowerCase();
        if (!q) return matchesStatus && matchesAction;
        const haystack = [
            log.action,
            log.actorEmail,
            log.details,
            log.ipAddress,
            log.targetType,
            String(log.targetId || ""),
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
        return matchesStatus && matchesAction && haystack.includes(q);
    });

    return (
        <div style={{ display: "grid", gap: 20, color: "#0f172a", textAlign: "left" }}>
            {/* Top Header & Pill Tab Switcher */}
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 14,
                }}
            >
                <div>
                    <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.02em" }}>
                        {isSuperAdmin ? "Audit Trail & Compliance" : "Reports & Audit Logs"}
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
                        {isSuperAdmin
                            ? "Platform-wide security event logs and compliance history"
                            : `Tenant #${user?.companyId} • Security event logs and exportable workforce analytics`}
                    </p>
                </div>

                <div
                    style={{
                        display: "flex",
                        background: "#ffffff",
                        border: "1px solid #e5e7eb",
                        borderRadius: 10,
                        padding: 4,
                        gap: 4,
                    }}
                >
                    <button
                        onClick={() => setActiveTab("audit")}
                        style={activeTab === "audit" ? activePillTab : inactivePillTab}
                    >
                        Security Audit ({logs.length})
                    </button>
                    {user?.companyId && (
                        <button
                            onClick={() => setActiveTab("reports")}
                            style={activeTab === "reports" ? activePillTab : inactivePillTab}
                        >
                            Workforce Reports
                        </button>
                    )}
                </div>
            </div>

            {/* 4 KPI Stat Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16 }}>
                <StatCard icon="📊" iconBg="#eff6ff" iconColor="#2563eb" label="Total Events" value={logs.length} />
                <StatCard icon="✔" iconBg="#dcfce7" iconColor="#15803d" label="Success Events" value={successCount} />
                <StatCard icon="⚠" iconBg="#fee2e2" iconColor="#b91c1c" label="Failed Events" value={failedCount} />
                <StatCard icon="🔍" iconBg="#f5f3ff" iconColor="#7c3aed" label="Unique Actions" value={uniqueActions.length} />
            </div>

            {error && (
                <div style={{ ...alertStyle, background: "#fef2f2", color: "#b91c1c", borderColor: "#fecaca" }}>
                    {error}
                </div>
            )}

            {/* ==================== TAB 1: SECURITY AUDIT TRAIL ==================== */}
            {activeTab === "audit" && (
                <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
                    <div
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 10,
                            padding: "16px 20px",
                            borderBottom: "1px solid #e5e7eb",
                            alignItems: "center",
                        }}
                    >
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search actor email, IP address, action, or details..."
                            style={{ ...inputStyle, flex: 1, minWidth: 230, background: "#f8fafc" }}
                        />
                        <select
                            value={actionFilter}
                            onChange={(e) => setActionFilter(e.target.value)}
                            style={{ ...inputStyle, background: "#f8fafc" }}
                        >
                            <option value="ALL">All Actions</option>
                            {uniqueActions.map((act) => (
                                <option key={act} value={act}>
                                    {act}
                                </option>
                            ))}
                        </select>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            style={{ ...inputStyle, background: "#f8fafc" }}
                        >
                            <option value="ALL">All Statuses</option>
                            <option value="SUCCESS">SUCCESS</option>
                            <option value="FAILED">FAILED</option>
                        </select>
                        <button onClick={loadLogs} style={secondaryBtnStyle}>
                            Refresh
                        </button>
                    </div>

                    {loadingLogs ? (
                        <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>Loading audit events...</p>
                    ) : filteredLogs.length === 0 ? (
                        <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>No audit events match your filter.</p>
                    ) : (
                        <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                <thead>
                                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                                    <th style={thStyle}>ID</th>
                                    <th style={thStyle}>Action</th>
                                    <th style={thStyle}>Actor</th>
                                    {isSuperAdmin && <th style={thStyle}>Company</th>}
                                    <th style={thStyle}>Status</th>
                                    <th style={thStyle}>Details</th>
                                    <th style={thStyle}>IP Address</th>
                                    <th style={thStyle}>Timestamp</th>
                                </tr>
                                </thead>
                                <tbody>
                                {filteredLogs.map((log) => {
                                    const isSuccess = (log.status || "").toUpperCase() === "SUCCESS";
                                    return (
                                        <tr key={log.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={tdStyle}>#{log.id}</td>
                                            <td style={{ ...tdStyle, fontWeight: 600 }}>{log.action}</td>
                                            <td style={tdStyle}>{log.actorEmail || "System"}</td>
                                            {isSuperAdmin && (
                                                <td style={tdStyle}>{log.companyId ? `#${log.companyId}` : "Platform"}</td>
                                            )}
                                            <td style={tdStyle}>
                                                    <span
                                                        style={{
                                                            padding: "3px 9px",
                                                            borderRadius: 999,
                                                            fontSize: 11,
                                                            fontWeight: 700,
                                                            background: isSuccess ? "#dcfce7" : "#fee2e2",
                                                            color: isSuccess ? "#15803d" : "#b91c1c",
                                                        }}
                                                    >
                                                        {log.status || "INFO"}
                                                    </span>
                                            </td>
                                            <td style={{ ...tdStyle, color: "#475569" }}>{log.details || "—"}</td>
                                            <td style={{ ...tdStyle, fontFamily: "monospace", fontSize: 12 }}>
                                                {log.ipAddress || "—"}
                                            </td>
                                            <td style={{ ...tdStyle, color: "#64748b", fontSize: 12 }}>
                                                {log.createdAt ? new Date(log.createdAt).toLocaleString() : "—"}
                                            </td>
                                        </tr>
                                    );
                                })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* ==================== TAB 2: WORKFORCE REPORTS & EXPORT ==================== */}
            {activeTab === "reports" && user?.companyId && (
                <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
                    <div
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 10,
                            padding: "16px 20px",
                            borderBottom: "1px solid #e5e7eb",
                            alignItems: "center",
                        }}
                    >
                        <select
                            value={reportType}
                            onChange={(e) => setReportType(e.target.value)}
                            style={inputStyle}
                        >
                            <option value="daily-attendance">Daily Attendance Report</option>
                            <option value="monthly-attendance">Monthly Attendance Report</option>
                            <option value="working-hours">Employee Working Hours Report</option>
                            <option value="leaves">Leave Summary Report</option>
                            <option value="teams">Team Activity Report</option>
                        </select>

                        {reportType === "daily-attendance" && (
                            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
                        )}

                        {reportType === "monthly-attendance" && (
                            <>
                                <input
                                    type="number"
                                    min={2020}
                                    max={2100}
                                    value={year}
                                    onChange={(e) => setYear(Number(e.target.value))}
                                    style={{ ...inputStyle, width: 90 }}
                                />
                                <input
                                    type="number"
                                    min={1}
                                    max={12}
                                    value={month}
                                    onChange={(e) => setMonth(Number(e.target.value))}
                                    style={{ ...inputStyle, width: 75 }}
                                />
                            </>
                        )}

                        {reportType === "working-hours" && (
                            <>
                                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={inputStyle} />
                                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={inputStyle} />
                            </>
                        )}

                        <button onClick={loadReportPreview} style={primaryBtnStyle}>
                            Run Report
                        </button>
                        <button onClick={() => handleExportReport("pdf")} style={secondaryBtnStyle}>
                            Export PDF
                        </button>
                        <button onClick={() => handleExportReport("excel")} style={secondaryBtnStyle}>
                            Export Excel (.xlsx)
                        </button>
                    </div>

                    {loadingReport ? (
                        <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>Generating report preview...</p>
                    ) : reportRows.length === 0 ? (
                        <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>
                            No records returned for the selected parameters.
                        </p>
                    ) : (
                        <div style={{ overflowX: "auto" }}>
                            <ReportTable reportType={reportType} rows={reportRows} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function ReportTable({ reportType, rows }) {
    if (reportType === "daily-attendance") {
        return (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                    <th style={thStyle}>Employee</th>
                    <th style={thStyle}>Date</th>
                    <th style={thStyle}>Clock In</th>
                    <th style={thStyle}>Clock Out</th>
                    <th style={thStyle}>Working Hrs</th>
                    <th style={thStyle}>Overtime Hrs</th>
                    <th style={thStyle}>Status</th>
                </tr>
                </thead>
                <tbody>
                {rows.map((r, i) => (
                    <tr key={r.employeeId || i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ ...tdStyle, fontWeight: 600 }}>{r.employeeName}</td>
                        <td style={tdStyle}>{r.attendanceDate}</td>
                        <td style={tdStyle}>{r.clockIn ? new Date(r.clockIn).toLocaleTimeString() : "—"}</td>
                        <td style={tdStyle}>{r.clockOut ? new Date(r.clockOut).toLocaleTimeString() : "—"}</td>
                        <td style={tdStyle}>{r.workingHours ?? 0}</td>
                        <td style={tdStyle}>{r.overtimeHours ?? 0}</td>
                        <td style={tdStyle}>{r.attendanceStatus}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        );
    }

    if (reportType === "monthly-attendance") {
        return (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                    <th style={thStyle}>Employee</th>
                    <th style={thStyle}>Working Days</th>
                    <th style={thStyle}>Present</th>
                    <th style={thStyle}>Absent</th>
                    <th style={thStyle}>Late</th>
                    <th style={thStyle}>Leaves</th>
                    <th style={thStyle}>Total Hours</th>
                </tr>
                </thead>
                <tbody>
                {rows.map((r, i) => (
                    <tr key={r.employeeId || i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ ...tdStyle, fontWeight: 600 }}>{r.employeeName}</td>
                        <td style={tdStyle}>{r.totalWorkingDays}</td>
                        <td style={tdStyle}>{r.presentDays}</td>
                        <td style={tdStyle}>{r.absentDays}</td>
                        <td style={tdStyle}>{r.lateDays}</td>
                        <td style={tdStyle}>{r.leaveDays}</td>
                        <td style={tdStyle}>{r.totalWorkingHours}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        );
    }

    if (reportType === "working-hours") {
        return (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                    <th style={thStyle}>Employee</th>
                    <th style={thStyle}>Regular Hours</th>
                    <th style={thStyle}>Overtime Hours</th>
                    <th style={thStyle}>Total Hours</th>
                </tr>
                </thead>
                <tbody>
                {rows.map((r, i) => (
                    <tr key={r.employeeId || i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ ...tdStyle, fontWeight: 600 }}>{r.employeeName}</td>
                        <td style={tdStyle}>{r.regularHours}</td>
                        <td style={tdStyle}>{r.overtimeHours}</td>
                        <td style={{ ...tdStyle, fontWeight: 700 }}>{r.totalHours}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        );
    }

    if (reportType === "leaves") {
        return (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                    <th style={thStyle}>Employee</th>
                    <th style={thStyle}>Applications</th>
                    <th style={thStyle}>Approved</th>
                    <th style={thStyle}>Rejected</th>
                    <th style={thStyle}>Pending</th>
                    <th style={thStyle}>Total Leave Days</th>
                </tr>
                </thead>
                <tbody>
                {rows.map((r, i) => (
                    <tr key={r.employeeId || i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ ...tdStyle, fontWeight: 600 }}>{r.employeeName}</td>
                        <td style={tdStyle}>{r.totalLeaveApplications}</td>
                        <td style={tdStyle}>{r.approvedLeaves}</td>
                        <td style={tdStyle}>{r.rejectedLeaves}</td>
                        <td style={tdStyle}>{r.pendingLeaves}</td>
                        <td style={{ ...tdStyle, fontWeight: 700 }}>{r.totalLeaveDays}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        );
    }

    return (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                <th style={thStyle}>Team</th>
                <th style={thStyle}>Employees (Active / Total)</th>
                <th style={thStyle}>Tasks (Done / Total)</th>
                <th style={thStyle}>Completion %</th>
            </tr>
            </thead>
            <tbody>
            {rows.map((r, i) => (
                <tr key={r.teamId || i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ ...tdStyle, fontWeight: 600 }}>{r.teamName}</td>
                    <td style={tdStyle}>{r.activeEmployees} / {r.totalEmployees}</td>
                    <td style={tdStyle}>{r.completedTasks} / {r.totalTasks}</td>
                    <td style={tdStyle}>{Math.round(r.completionPercentage ?? 0)}%</td>
                </tr>
            ))}
            </tbody>
        </table>
    );
}

function StatCard({ icon, iconBg, iconColor, label, value }) {
    return (
        <div style={{ ...cardStyle, display: "flex", alignItems: "center", gap: 14, padding: "16px 18px" }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: iconBg, color: iconColor, display: "grid", placeItems: "center", fontSize: 18, flexShrink: 0 }}>
                {icon}
            </div>
            <div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", lineHeight: 1.2, marginTop: 2 }}>{value}</div>
            </div>
        </div>
    );
}

const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: 20,
    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03)",
    textAlign: "left",
};

const activePillTab = { padding: "6px 14px", borderRadius: 7, border: "none", background: "#2563eb", color: "#ffffff", fontSize: 12.5, fontWeight: 600, cursor: "pointer" };
const inactivePillTab = { padding: "6px 14px", borderRadius: 7, border: "none", background: "transparent", color: "#475569", fontSize: 12.5, fontWeight: 600, cursor: "pointer" };
const inputStyle = { padding: "9px 12px", borderRadius: 8, border: "1px solid #d1d5db", fontSize: 13.5, color: "#0f172a", background: "#ffffff" };
const primaryBtnStyle = { padding: "9px 16px", background: "#2563eb", color: "#ffffff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" };
const secondaryBtnStyle = { padding: "8px 14px", background: "#ffffff", color: "#0f172a", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" };
const alertStyle = { padding: "12px 16px", borderRadius: 10, border: "1px solid", fontSize: 13 };
const thStyle = { padding: "11px 16px", textAlign: "left", fontWeight: 600, fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.04em", color: "#64748b" };
const tdStyle = { padding: "12px 16px", textAlign: "left", color: "#0f172a" };