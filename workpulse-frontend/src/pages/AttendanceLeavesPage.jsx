import { useEffect, useState } from "react";
import api from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

const SESSION_STORAGE_KEY = "workpulse_active_session_token";

export default function AttendanceLeavesPage() {
    const { hasRole } = useAuth();
    const [tab, setTab] = useState("attendance");

    // --- 1. Attendance & Shifts State ---
    const [today, setToday] = useState(null);
    const [monthly, setMonthly] = useState([]);
    const [shifts, setShifts] = useState([]);
    const [selectedShiftId, setSelectedShiftId] = useState("");
    const [breakType, setBreakType] = useState("LUNCH");
    const [correctionForm, setCorrectionForm] = useState({
        requestedClockIn: "",
        requestedClockOut: "",
        reason: "",
    });
    const [pendingCorrections, setPendingCorrections] = useState([]);

    // --- 2. Work Sessions State ---
    const [activeToken, setActiveToken] = useState(
        () => localStorage.getItem(SESSION_STORAGE_KEY) || ""
    );
    const [sessionStatus, setSessionStatus] = useState(null);
    const [sessionHistory, setSessionHistory] = useState([]);

    // --- 3. Leaves & Holidays State ---
    const [balances, setBalances] = useState([]);
    const [myLeaves, setMyLeaves] = useState([]);
    const [pendingLeaves, setPendingLeaves] = useState([]);
    const [leaveTypes, setLeaveTypes] = useState([]);
    const [holidays, setHolidays] = useState([]);
    const [employees, setEmployees] = useState([]);

    const [leaveForm, setLeaveForm] = useState({
        leaveTypeId: "",
        startDate: "",
        endDate: "",
        reason: "",
    });
    const [newLeaveType, setNewLeaveType] = useState({
        name: "",
        description: "",
        annualEntitlement: 12,
        paidLeave: true,
    });
    const [allocateForm, setAllocateForm] = useState({
        employeeId: "",
        leaveTypeId: "",
        leaveYear: new Date().getFullYear(),
        allocatedDays: 12,
    });
    const [newHoliday, setNewHoliday] = useState({
        holidayName: "",
        holidayDate: "",
        description: "",
    });

    // --- 4. Daily Work Reports State ---
    const [myReports, setMyReports] = useState([]);
    const [pendingReports, setPendingReports] = useState([]);
    const [reportForm, setReportForm] = useState({
        reportDate: new Date().toISOString().slice(0, 10),
        completedTasks: "",
        workSummary: "",
        pendingTasks: "",
        issuesBlockers: "",
        nextDayPlan: "",
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const isAdminOrHr = hasRole("COMPANY_ADMIN", "HR_MANAGER");
    const canReviewTeam = hasRole("COMPANY_ADMIN", "HR_MANAGER", "TEAM_LEADER");

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    const loadAll = async () => {
        setError("");
        const [
            todayRes,
            monthlyRes,
            shiftsRes,
            sessionsRes,
            balRes,
            myLeaveRes,
            typesRes,
            holRes,
            myRepRes,
        ] = await Promise.all([
            api.get("/attendance/today").catch(() => null),
            api.get(`/attendance/monthly?year=${year}&month=${month}`).catch(() => null),
            api.get("/shifts").catch(() => null),
            api.get("/activity/sessions/my-history").catch(() => null),
            api.get(`/leaves/balance?year=${year}`).catch(() => null),
            api.get("/leaves/my").catch(() => null),
            api.get("/leave-types").catch(() => null),
            api.get("/holidays").catch(() => null),
            api.get("/work-reports/my").catch(() => null),
        ]);

        setToday(todayRes?.data || null);
        setMonthly(Array.isArray(monthlyRes?.data) ? monthlyRes.data : []);

        const shiftList = Array.isArray(shiftsRes?.data) ? shiftsRes.data : [];
        setShifts(shiftList);
        if (shiftList.length > 0 && !selectedShiftId) {
            setSelectedShiftId(String(shiftList[0].id));
        }

        const sessList = Array.isArray(sessionsRes?.data) ? sessionsRes.data : [];
        setSessionHistory(sessList);
        const openSession = sessList.find((s) => s.status === "ACTIVE" || s.status === "IDLE");
        if (openSession && !activeToken) {
            setActiveToken(openSession.sessionToken);
            localStorage.setItem(SESSION_STORAGE_KEY, openSession.sessionToken);
        }

        setBalances(Array.isArray(balRes?.data) ? balRes.data : []);
        setMyLeaves(Array.isArray(myLeaveRes?.data) ? myLeaveRes.data : []);

        const ltList = Array.isArray(typesRes?.data) ? typesRes.data : [];
        setLeaveTypes(ltList);
        if (ltList.length > 0) {
            setLeaveForm((prev) => ({
                ...prev,
                leaveTypeId: prev.leaveTypeId || String(ltList[0].id),
            }));
            setAllocateForm((prev) => ({
                ...prev,
                leaveTypeId: prev.leaveTypeId || String(ltList[0].id),
            }));
        }

        setHolidays(Array.isArray(holRes?.data) ? holRes.data : []);
        setMyReports(Array.isArray(myRepRes?.data) ? myRepRes.data : []);

        if (canReviewTeam) {
            const [pendL, pendR] = await Promise.all([
                api.get("/leaves/pending").catch(() => null),
                api.get("/work-reports/pending-review").catch(() => null),
            ]);
            setPendingLeaves(Array.isArray(pendL?.data) ? pendL.data : []);
            setPendingReports(Array.isArray(pendR?.data) ? pendR.data : []);
        }

        if (isAdminOrHr) {
            const [pendC, empRes] = await Promise.all([
                api.get("/attendance/corrections/pending").catch(() => null),
                api.get("/employees").catch(() => null),
            ]);
            setPendingCorrections(Array.isArray(pendC?.data) ? pendC.data : []);
            const empList = Array.isArray(empRes?.data) ? empRes.data : [];
            setEmployees(empList);
            if (empList.length > 0) {
                setAllocateForm((prev) => ({
                    ...prev,
                    employeeId: prev.employeeId || String(empList[0].id),
                }));
            }
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    // Automatic 60-second heartbeat while a work session token is active
    useEffect(() => {
        if (!activeToken) return;
        const interval = setInterval(() => {
            api
                .post("/activity/sessions/heartbeat", {
                    sessionToken: activeToken,
                    browserVisible: document.visibilityState === "visible",
                })
                .then((res) => setSessionStatus(res.data))
                .catch(() => null);
        }, 60000);
        return () => clearInterval(interval);
    }, [activeToken]);

    const runAction = async (fn, successMessage) => {
        setError("");
        setSuccess("");
        try {
            const res = await fn();
            if (successMessage) setSuccess(successMessage);
            await loadAll();
            return res;
        } catch (err) {
            setError(err.response?.data?.message || "Operation failed");
            return null;
        }
    };

    // --- Session Handlers ---
    const handleStartSession = async () => {
        const res = await runAction(
            () => api.post("/activity/sessions/start"),
            "Work session started."
        );
        if (res?.data?.sessionToken) {
            setActiveToken(res.data.sessionToken);
            setSessionStatus(res.data);
            localStorage.setItem(SESSION_STORAGE_KEY, res.data.sessionToken);
        }
    };

    const handleHeartbeat = () =>
        runAction(async () => {
            const res = await api.post("/activity/sessions/heartbeat", {
                sessionToken: activeToken,
                browserVisible: document.visibilityState === "visible",
            });
            setSessionStatus(res.data);
        }, "Session heartbeat recorded.");

    const handleActivityPing = () =>
        runAction(async () => {
            const res = await api.post("/activity/sessions/activity", {
                sessionToken: activeToken,
            });
            setSessionStatus((prev) => ({ ...prev, status: res.data.status }));
        }, "Active interaction recorded.");

    const handleEndSession = () =>
        runAction(async () => {
            await api.post("/activity/sessions/end", { sessionToken: activeToken });
            localStorage.removeItem(SESSION_STORAGE_KEY);
            setActiveToken("");
            setSessionStatus(null);
        }, "Work session ended.");

    // --- Leave & Holiday Handlers ---
    const handleApplyLeave = (e) => {
        e.preventDefault();
        runAction(
            () =>
                api.post("/leaves", {
                    leaveTypeId: Number(leaveForm.leaveTypeId),
                    startDate: leaveForm.startDate,
                    endDate: leaveForm.endDate,
                    reason: leaveForm.reason,
                }),
            "Leave request submitted."
        );
    };

    const handleCreateLeaveType = (e) => {
        e.preventDefault();
        runAction(
            () =>
                api.post("/leave-types", {
                    name: newLeaveType.name,
                    description: newLeaveType.description,
                    annualEntitlement: Number(newLeaveType.annualEntitlement),
                    paidLeave: Boolean(newLeaveType.paidLeave),
                }),
            `Leave type "${newLeaveType.name}" created.`
        );
    };

    const handleAllocateBalance = (e) => {
        e.preventDefault();
        runAction(
            () =>
                api.post("/leaves/allocate", {
                    employeeId: Number(allocateForm.employeeId),
                    leaveTypeId: Number(allocateForm.leaveTypeId),
                    leaveYear: Number(allocateForm.leaveYear),
                    allocatedDays: Number(allocateForm.allocatedDays),
                }),
            "Leave balance allocated."
        );
    };

    const handleCreateHoliday = (e) => {
        e.preventDefault();
        runAction(
            () =>
                api.post("/holidays", {
                    holidayName: newHoliday.holidayName,
                    holidayDate: newHoliday.holidayDate,
                    description: newHoliday.description,
                }),
            `Holiday "${newHoliday.holidayName}" added.`
        );
    };

    // --- Work Report Handlers ---
    const handleCreateReport = (e) => {
        e.preventDefault();
        runAction(
            () => api.post("/work-reports", reportForm),
            "Daily work report saved as draft."
        );
    };

    return (
        <div style={{ display: "grid", gap: 20, color: "#0f172a", textAlign: "left" }}>
            {/* Header & Tabs */}
            <div
                style={{
                    ...cardStyle,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                }}
            >
                <div>
                    <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 700 }}>
                        Attendance, Sessions & Leave Management
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#475569" }}>
                        Daily shift clock-in, live activity tracking, leave requests, and work reports
                    </p>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <button
                        onClick={() => setTab("attendance")}
                        style={tab === "attendance" ? primaryBtnStyle : secondaryBtnStyle}
                    >
                        Attendance & Breaks
                    </button>
                    <button
                        onClick={() => setTab("sessions")}
                        style={tab === "sessions" ? primaryBtnStyle : secondaryBtnStyle}
                    >
                        Work Sessions
                    </button>
                    <button
                        onClick={() => setTab("leaves")}
                        style={tab === "leaves" ? primaryBtnStyle : secondaryBtnStyle}
                    >
                        Leaves & Holidays
                    </button>
                    <button
                        onClick={() => setTab("reports")}
                        style={tab === "reports" ? primaryBtnStyle : secondaryBtnStyle}
                    >
                        Daily Work Reports
                    </button>
                </div>
            </div>

            {error && (
                <div style={{ ...alertStyle, background: "#fef2f2", color: "#b91c1c", borderColor: "#fecaca" }}>
                    {error}
                </div>
            )}
            {success && (
                <div style={{ ...alertStyle, background: "#f0fdf4", color: "#15803d", borderColor: "#bbf7d0" }}>
                    {success}
                </div>
            )}

            {/* ==================== TAB 1: ATTENDANCE & BREAKS ==================== */}
            {tab === "attendance" && (
                <>
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Today's Shift & Clock Controls</h3>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 16 }}>
                            <select
                                value={selectedShiftId}
                                onChange={(e) => setSelectedShiftId(e.target.value)}
                                style={inputStyle}
                            >
                                {shifts.length === 0 ? (
                                    <option value="1">Default Shift (#1)</option>
                                ) : (
                                    shifts.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.shiftName} ({s.startTime} - {s.endTime})
                                        </option>
                                    ))
                                )}
                            </select>

                            <button
                                onClick={() =>
                                    runAction(
                                        () =>
                                            api.post("/attendance/clock-in", {
                                                shiftId: Number(selectedShiftId || 1),
                                            }),
                                        "Clocked in successfully."
                                    )
                                }
                                style={primaryBtnStyle}
                            >
                                Clock In
                            </button>

                            <button
                                onClick={() =>
                                    runAction(() => api.post("/attendance/clock-out"), "Clocked out successfully.")
                                }
                                style={{ ...primaryBtnStyle, background: "#0f172a" }}
                            >
                                Clock Out
                            </button>

                            <select
                                value={breakType}
                                onChange={(e) => setBreakType(e.target.value)}
                                style={inputStyle}
                            >
                                <option value="LUNCH">LUNCH</option>
                                <option value="TEA">TEA</option>
                                <option value="PERSONAL">PERSONAL</option>
                            </select>

                            <button
                                onClick={() =>
                                    runAction(
                                        () => api.post("/attendance/break-start", { breakType }),
                                        "Break started."
                                    )
                                }
                                style={secondaryBtnStyle}
                            >
                                Start Break
                            </button>

                            <button
                                onClick={() =>
                                    runAction(() => api.post("/attendance/break-end"), "Break ended.")
                                }
                                style={secondaryBtnStyle}
                            >
                                End Break
                            </button>
                        </div>

                        {today ? (
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                                    gap: 12,
                                    background: "#f8fafc",
                                    padding: 14,
                                    borderRadius: 8,
                                    border: "1px solid #e2e8f0",
                                    fontSize: 13,
                                }}
                            >
                                <div>
                                    <strong>Status:</strong> {today.status}
                                </div>
                                <div>
                                    <strong>Clock In:</strong>{" "}
                                    {today.clockIn ? new Date(today.clockIn).toLocaleTimeString() : "—"}
                                </div>
                                <div>
                                    <strong>Clock Out:</strong>{" "}
                                    {today.clockOut ? new Date(today.clockOut).toLocaleTimeString() : "—"}
                                </div>
                                <div>
                                    <strong>Working:</strong> {today.workingMinutes ?? 0} mins
                                </div>
                                <div>
                                    <strong>Break:</strong> {today.breakMinutes ?? 0} mins
                                </div>
                                <div>
                                    <strong>Late / OT:</strong> {today.lateMinutes ?? 0}m / {today.overtimeMinutes ?? 0}m
                                </div>
                            </div>
                        ) : (
                            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                                No attendance record for today yet. Select a shift and click Clock In.
                            </p>
                        )}
                    </div>

                    {/* Monthly Attendance */}
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>
                            Monthly Attendance Log ({year}-{String(month).padStart(2, "0")})
                        </h3>
                        {monthly.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>No attendance logs found for this month.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                                        <th style={thStyle}>Date</th>
                                        <th style={thStyle}>Clock In</th>
                                        <th style={thStyle}>Clock Out</th>
                                        <th style={thStyle}>Working</th>
                                        <th style={thStyle}>Break</th>
                                        <th style={thStyle}>Late</th>
                                        <th style={thStyle}>Status</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {monthly.map((row) => (
                                        <tr key={row.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={{ ...tdStyle, fontWeight: 600 }}>{row.attendanceDate}</td>
                                            <td style={tdStyle}>
                                                {row.clockIn ? new Date(row.clockIn).toLocaleTimeString() : "—"}
                                            </td>
                                            <td style={tdStyle}>
                                                {row.clockOut ? new Date(row.clockOut).toLocaleTimeString() : "—"}
                                            </td>
                                            <td style={tdStyle}>{row.workingMinutes ?? 0} mins</td>
                                            <td style={tdStyle}>{row.breakMinutes ?? 0} mins</td>
                                            <td style={tdStyle}>{row.lateMinutes ?? 0} mins</td>
                                            <td style={tdStyle}>{row.status}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Request Correction */}
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Request Attendance Correction</h3>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                runAction(
                                    () =>
                                        api.post("/attendance/correction", {
                                            requestedClockIn: correctionForm.requestedClockIn || null,
                                            requestedClockOut: correctionForm.requestedClockOut || null,
                                            reason: correctionForm.reason,
                                        }),
                                    "Correction request submitted."
                                );
                            }}
                            style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                                gap: 12,
                            }}
                        >
                            <div>
                                <label style={labelStyle}>Requested Clock-In</label>
                                <input
                                    type="datetime-local"
                                    value={correctionForm.requestedClockIn}
                                    onChange={(e) =>
                                        setCorrectionForm({ ...correctionForm, requestedClockIn: e.target.value })
                                    }
                                    style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                />
                            </div>
                            <div>
                                <label style={labelStyle}>Requested Clock-Out</label>
                                <input
                                    type="datetime-local"
                                    value={correctionForm.requestedClockOut}
                                    onChange={(e) =>
                                        setCorrectionForm({ ...correctionForm, requestedClockOut: e.target.value })
                                    }
                                    style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                />
                            </div>
                            <div>
                                <label style={labelStyle}>Reason *</label>
                                <input
                                    required
                                    value={correctionForm.reason}
                                    onChange={(e) =>
                                        setCorrectionForm({ ...correctionForm, reason: e.target.value })
                                    }
                                    placeholder="Missed punch / network issue"
                                    style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                />
                            </div>
                            <div style={{ display: "flex", alignItems: "flex-end" }}>
                                <button type="submit" style={primaryBtnStyle}>
                                    Submit Request
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Pending Corrections (Admin / HR) — uses CorrectionReviewRequest(boolean approved, String reviewComment) */}
                    {isAdminOrHr && pendingCorrections.length > 0 && (
                        <div style={cardStyle}>
                            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>
                                Pending Attendance Corrections (Admin / HR)
                            </h3>
                            {pendingCorrections.map((c) => (
                                <div
                                    key={c.id}
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                        gap: 10,
                                        padding: "10px 0",
                                        borderBottom: "1px solid #f1f5f9",
                                        fontSize: 13,
                                    }}
                                >
                                    <div>
                                        <strong>Correction #{c.id}</strong> — {c.reason} ({c.requestedClockIn || "—"} →{" "}
                                        {c.requestedClockOut || "—"})
                                    </div>
                                    <div style={{ display: "flex", gap: 8 }}>
                                        <button
                                            onClick={() =>
                                                runAction(
                                                    () =>
                                                        api.post(`/attendance/corrections/${c.id}/review`, {
                                                            approved: true,
                                                            reviewComment: "Approved by manager",
                                                        }),
                                                    "Correction approved."
                                                )
                                            }
                                            style={{ ...primaryBtnStyle, background: "#16a34a" }}
                                        >
                                            Approve
                                        </button>
                                        <button
                                            onClick={() =>
                                                runAction(
                                                    () =>
                                                        api.post(`/attendance/corrections/${c.id}/review`, {
                                                            approved: false,
                                                            reviewComment: "Rejected by manager",
                                                        }),
                                                    "Correction rejected."
                                                )
                                            }
                                            style={{ ...primaryBtnStyle, background: "#dc2626" }}
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* ==================== TAB 2: WORK SESSIONS ==================== */}
            {tab === "sessions" && (
                <>
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Live Work Session Tracker</h3>
                        <p style={{ margin: "0 0 14px", fontSize: 13, color: "#475569" }}>
                            Tracks active browser presence and heartbeats via <code>/api/activity/sessions</code>.
                        </p>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
                            <button onClick={handleStartSession} style={primaryBtnStyle}>
                                Start Session
                            </button>
                            <button
                                onClick={handleHeartbeat}
                                disabled={!activeToken}
                                style={secondaryBtnStyle}
                            >
                                Send Heartbeat
                            </button>
                            <button
                                onClick={handleActivityPing}
                                disabled={!activeToken}
                                style={secondaryBtnStyle}
                            >
                                Record Activity
                            </button>
                            <button
                                onClick={handleEndSession}
                                disabled={!activeToken}
                                style={{ ...primaryBtnStyle, background: "#dc2626" }}
                            >
                                End Session
                            </button>
                        </div>

                        {activeToken ? (
                            <div
                                style={{
                                    background: "#f8fafc",
                                    padding: 12,
                                    borderRadius: 8,
                                    border: "1px solid #e2e8f0",
                                    fontSize: 13,
                                }}
                            >
                                <div>
                                    <strong>Active Session Token:</strong> <code>{activeToken}</code>
                                </div>
                                {sessionStatus && (
                                    <div style={{ marginTop: 4 }}>
                                        <strong>Status:</strong> {sessionStatus.status} •{" "}
                                        <strong>Last Seen:</strong> {sessionStatus.lastSeenAt || sessionStatus.startedAt}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                                No active session token stored in browser. Click Start Session to begin tracking.
                            </p>
                        )}
                    </div>

                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>My Work Session History</h3>
                        {sessionHistory.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>No work sessions recorded yet.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                                        <th style={thStyle}>ID</th>
                                        <th style={thStyle}>Started At</th>
                                        <th style={thStyle}>Last Seen</th>
                                        <th style={thStyle}>Ended At</th>
                                        <th style={thStyle}>Visible</th>
                                        <th style={thStyle}>Status</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {sessionHistory.map((s) => (
                                        <tr key={s.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={tdStyle}>#{s.id}</td>
                                            <td style={tdStyle}>{s.startedAt ? new Date(s.startedAt).toLocaleString() : "—"}</td>
                                            <td style={tdStyle}>{s.lastSeenAt ? new Date(s.lastSeenAt).toLocaleString() : "—"}</td>
                                            <td style={tdStyle}>{s.endedAt ? new Date(s.endedAt).toLocaleString() : "—"}</td>
                                            <td style={tdStyle}>{s.browserVisible ? "Yes" : "Hidden"}</td>
                                            <td style={tdStyle}>{s.status}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* ==================== TAB 3: LEAVES & HOLIDAYS ==================== */}
            {tab === "leaves" && (
                <>
                    {/* Leave Balances */}
                    {balances.length > 0 && (
                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                                gap: 16,
                            }}
                        >
                            {balances.map((b) => {
                                const lt = leaveTypes.find((t) => t.id === b.leaveTypeId);
                                return (
                                    <div key={b.id} style={cardStyle}>
                                        <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
                                            {lt ? lt.name : `Leave Type #${b.leaveTypeId}`} ({b.leaveYear})
                                        </div>
                                        <div style={{ fontSize: 22, fontWeight: 700, margin: "6px 0" }}>
                                            {b.availableDays ?? b.allocatedDays - b.usedDays} days left
                                        </div>
                                        <div style={{ fontSize: 12, color: "#64748b" }}>
                                            Allocated: {b.allocatedDays} • Used: {b.usedDays}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Apply for Leave */}
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Apply for Leave</h3>
                        <form
                            onSubmit={handleApplyLeave}
                            style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                                gap: 12,
                            }}
                        >
                            <select
                                required
                                value={leaveForm.leaveTypeId}
                                onChange={(e) => setLeaveForm({ ...leaveForm, leaveTypeId: e.target.value })}
                                style={inputStyle}
                            >
                                {leaveTypes.map((lt) => (
                                    <option key={lt.id} value={lt.id}>
                                        {lt.name} ({lt.paidLeave ? "Paid" : "Unpaid"})
                                    </option>
                                ))}
                            </select>
                            <input
                                type="date"
                                required
                                value={leaveForm.startDate}
                                onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                                style={inputStyle}
                            />
                            <input
                                type="date"
                                required
                                value={leaveForm.endDate}
                                onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                                style={inputStyle}
                            />
                            <input
                                required
                                value={leaveForm.reason}
                                onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                                placeholder="Reason for leave *"
                                style={inputStyle}
                            />
                            <button type="submit" style={primaryBtnStyle}>
                                Submit Leave
                            </button>
                        </form>
                    </div>

                    {/* My Leave History */}
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>My Leave History</h3>
                        {myLeaves.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>No leave requests submitted yet.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                                        <th style={thStyle}>Dates</th>
                                        <th style={thStyle}>Days</th>
                                        <th style={thStyle}>Reason</th>
                                        <th style={thStyle}>Status</th>
                                        <th style={thStyle}>Remarks</th>
                                        <th style={thStyle}>Action</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {myLeaves.map((lr) => (
                                        <tr key={lr.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={tdStyle}>
                                                {lr.startDate} → {lr.endDate}
                                            </td>
                                            <td style={tdStyle}>{lr.totalDays}</td>
                                            <td style={tdStyle}>{lr.reason}</td>
                                            <td style={tdStyle}>{lr.status}</td>
                                            <td style={tdStyle}>{lr.remarks || "—"}</td>
                                            <td style={tdStyle}>
                                                {lr.status === "PENDING" && (
                                                    <button
                                                        onClick={() =>
                                                            runAction(
                                                                () => api.post(`/leaves/${lr.id}/cancel`),
                                                                "Leave request cancelled."
                                                            )
                                                        }
                                                        style={secondaryBtnStyle}
                                                    >
                                                        Cancel
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Pending Leave Approvals (Admin / HR / Team Leader) — uses LeaveReviewRequest(boolean approved, String remarks) */}
                    {canReviewTeam && pendingLeaves.length > 0 && (
                        <div style={cardStyle}>
                            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Pending Team Leave Requests</h3>
                            {pendingLeaves.map((lr) => (
                                <div
                                    key={lr.id}
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                        gap: 10,
                                        padding: "10px 0",
                                        borderBottom: "1px solid #f1f5f9",
                                        fontSize: 13,
                                    }}
                                >
                                    <div>
                                        <strong>Employee #{lr.employeeId}</strong> • {lr.startDate} to {lr.endDate} (
                                        {lr.totalDays}d) — {lr.reason}
                                    </div>
                                    <div style={{ display: "flex", gap: 8 }}>
                                        <button
                                            onClick={() =>
                                                runAction(
                                                    () =>
                                                        api.post(`/leaves/${lr.id}/review`, {
                                                            approved: true,
                                                            remarks: "Approved",
                                                        }),
                                                    "Leave request approved."
                                                )
                                            }
                                            style={{ ...primaryBtnStyle, background: "#16a34a" }}
                                        >
                                            Approve
                                        </button>
                                        <button
                                            onClick={() =>
                                                runAction(
                                                    () =>
                                                        api.post(`/leaves/${lr.id}/review`, {
                                                            approved: false,
                                                            remarks: "Rejected",
                                                        }),
                                                    "Leave request rejected."
                                                )
                                            }
                                            style={{ ...primaryBtnStyle, background: "#dc2626" }}
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Admin / HR Configuration: Leave Types, Balance Allocation & Holidays */}
                    {isAdminOrHr && (
                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
                                gap: 16,
                            }}
                        >
                            {/* Create Leave Type */}
                            <div style={cardStyle}>
                                <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Configure Leave Type</h3>
                                <form onSubmit={handleCreateLeaveType} style={{ display: "grid", gap: 10 }}>
                                    <input
                                        required
                                        value={newLeaveType.name}
                                        onChange={(e) => setNewLeaveType({ ...newLeaveType, name: e.target.value })}
                                        placeholder="Leave Type Name (e.g. Casual Leave) *"
                                        style={inputStyle}
                                    />
                                    <input
                                        type="number"
                                        min={0}
                                        required
                                        value={newLeaveType.annualEntitlement}
                                        onChange={(e) =>
                                            setNewLeaveType({ ...newLeaveType, annualEntitlement: e.target.value })
                                        }
                                        placeholder="Annual Entitlement Days"
                                        style={inputStyle}
                                    />
                                    <input
                                        value={newLeaveType.description}
                                        onChange={(e) =>
                                            setNewLeaveType({ ...newLeaveType, description: e.target.value })
                                        }
                                        placeholder="Description"
                                        style={inputStyle}
                                    />
                                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                                        <input
                                            type="checkbox"
                                            checked={newLeaveType.paidLeave}
                                            onChange={(e) =>
                                                setNewLeaveType({ ...newLeaveType, paidLeave: e.target.checked })
                                            }
                                        />
                                        Paid Leave
                                    </label>
                                    <button type="submit" style={primaryBtnStyle}>
                                        Add Leave Type
                                    </button>
                                </form>
                            </div>

                            {/* Allocate Leave Balance */}
                            <div style={cardStyle}>
                                <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Allocate Employee Leave Balance</h3>
                                <form onSubmit={handleAllocateBalance} style={{ display: "grid", gap: 10 }}>
                                    <select
                                        required
                                        value={allocateForm.employeeId}
                                        onChange={(e) =>
                                            setAllocateForm({ ...allocateForm, employeeId: e.target.value })
                                        }
                                        style={inputStyle}
                                    >
                                        {employees.map((emp) => (
                                            <option key={emp.id} value={emp.id}>
                                                {emp.employeeCode} — {emp.firstName} {emp.lastName || ""}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        required
                                        value={allocateForm.leaveTypeId}
                                        onChange={(e) =>
                                            setAllocateForm({ ...allocateForm, leaveTypeId: e.target.value })
                                        }
                                        style={inputStyle}
                                    >
                                        {leaveTypes.map((lt) => (
                                            <option key={lt.id} value={lt.id}>
                                                {lt.name}
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        type="number"
                                        min={0}
                                        required
                                        value={allocateForm.allocatedDays}
                                        onChange={(e) =>
                                            setAllocateForm({ ...allocateForm, allocatedDays: e.target.value })
                                        }
                                        placeholder="Allocated Days"
                                        style={inputStyle}
                                    />
                                    <button type="submit" style={primaryBtnStyle}>
                                        Allocate Balance
                                    </button>
                                </form>
                            </div>

                            {/* Add Company Holiday */}
                            <div style={cardStyle}>
                                <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Add Company Holiday</h3>
                                <form onSubmit={handleCreateHoliday} style={{ display: "grid", gap: 10 }}>
                                    <input
                                        required
                                        value={newHoliday.holidayName}
                                        onChange={(e) =>
                                            setNewHoliday({ ...newHoliday, holidayName: e.target.value })
                                        }
                                        placeholder="Holiday Name *"
                                        style={inputStyle}
                                    />
                                    <input
                                        type="date"
                                        required
                                        value={newHoliday.holidayDate}
                                        onChange={(e) =>
                                            setNewHoliday({ ...newHoliday, holidayDate: e.target.value })
                                        }
                                        style={inputStyle}
                                    />
                                    <input
                                        value={newHoliday.description}
                                        onChange={(e) =>
                                            setNewHoliday({ ...newHoliday, description: e.target.value })
                                        }
                                        placeholder="Description"
                                        style={inputStyle}
                                    />
                                    <button type="submit" style={primaryBtnStyle}>
                                        Add Holiday
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* Company Holidays List */}
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Company Holidays Calendar</h3>
                        {holidays.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>No holidays added yet.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                                        <th style={thStyle}>Date</th>
                                        <th style={thStyle}>Holiday Name</th>
                                        <th style={thStyle}>Description</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {holidays.map((h) => (
                                        <tr key={h.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={{ ...tdStyle, fontWeight: 600 }}>{h.holidayDate}</td>
                                            <td style={tdStyle}>{h.holidayName}</td>
                                            <td style={tdStyle}>{h.description || "—"}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* ==================== TAB 4: DAILY WORK REPORTS ==================== */}
            {tab === "reports" && (
                <>
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Create Daily Work Report</h3>
                        <form onSubmit={handleCreateReport} style={{ display: "grid", gap: 12 }}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                                <div>
                                    <label style={labelStyle}>Report Date *</label>
                                    <input
                                        type="date"
                                        required
                                        value={reportForm.reportDate}
                                        onChange={(e) => setReportForm({ ...reportForm, reportDate: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Next Day Plan</label>
                                    <input
                                        value={reportForm.nextDayPlan}
                                        onChange={(e) => setReportForm({ ...reportForm, nextDayPlan: e.target.value })}
                                        placeholder="Planned tasks for tomorrow"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                            </div>
                            <textarea
                                required
                                rows={2}
                                value={reportForm.completedTasks}
                                onChange={(e) => setReportForm({ ...reportForm, completedTasks: e.target.value })}
                                placeholder="Completed Tasks *"
                                style={inputStyle}
                            />
                            <textarea
                                required
                                rows={2}
                                value={reportForm.workSummary}
                                onChange={(e) => setReportForm({ ...reportForm, workSummary: e.target.value })}
                                placeholder="Work Summary *"
                                style={inputStyle}
                            />
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                                <input
                                    value={reportForm.pendingTasks}
                                    onChange={(e) => setReportForm({ ...reportForm, pendingTasks: e.target.value })}
                                    placeholder="Pending Tasks"
                                    style={inputStyle}
                                />
                                <input
                                    value={reportForm.issuesBlockers}
                                    onChange={(e) => setReportForm({ ...reportForm, issuesBlockers: e.target.value })}
                                    placeholder="Issues / Blockers"
                                    style={inputStyle}
                                />
                            </div>
                            <div>
                                <button type="submit" style={primaryBtnStyle}>
                                    Save Draft Report
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* My Work Reports History */}
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>My Work Reports</h3>
                        {myReports.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>No daily work reports created yet.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                                        <th style={thStyle}>Date</th>
                                        <th style={thStyle}>Summary</th>
                                        <th style={thStyle}>Status</th>
                                        <th style={thStyle}>Feedback</th>
                                        <th style={thStyle}>Action</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {myReports.map((rep) => (
                                        <tr key={rep.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={{ ...tdStyle, fontWeight: 600 }}>{rep.reportDate}</td>
                                            <td style={tdStyle}>{rep.workSummary}</td>
                                            <td style={tdStyle}>{rep.status}</td>
                                            <td style={tdStyle}>{rep.feedback || "—"}</td>
                                            <td style={tdStyle}>
                                                {rep.status === "DRAFT" && (
                                                    <button
                                                        onClick={() =>
                                                            runAction(
                                                                () => api.post(`/work-reports/${rep.id}/submit`),
                                                                "Work report submitted for review."
                                                            )
                                                        }
                                                        style={primaryBtnStyle}
                                                    >
                                                        Submit
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Pending Reports for Manager Review — uses WorkReportReviewRequest(boolean approved, String feedback) */}
                    {canReviewTeam && pendingReports.length > 0 && (
                        <div style={cardStyle}>
                            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Reports Pending Review</h3>
                            {pendingReports.map((rep) => (
                                <div
                                    key={rep.id}
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                        gap: 10,
                                        padding: "10px 0",
                                        borderBottom: "1px solid #f1f5f9",
                                        fontSize: 13,
                                    }}
                                >
                                    <div>
                                        <strong>Employee #{rep.employeeId}</strong> ({rep.reportDate}): {rep.workSummary}
                                    </div>
                                    <div style={{ display: "flex", gap: 8 }}>
                                        <button
                                            onClick={() =>
                                                runAction(
                                                    () =>
                                                        api.post(`/work-reports/${rep.id}/review`, {
                                                            approved: true,
                                                            feedback: "Reviewed and approved",
                                                        }),
                                                    "Report marked as reviewed."
                                                )
                                            }
                                            style={{ ...primaryBtnStyle, background: "#16a34a" }}
                                        >
                                            Approve
                                        </button>
                                        <button
                                            onClick={() =>
                                                runAction(
                                                    () =>
                                                        api.post(`/work-reports/${rep.id}/review`, {
                                                            approved: false,
                                                            feedback: "Please add more details",
                                                        }),
                                                    "Returned for revision."
                                                )
                                            }
                                            style={{ ...primaryBtnStyle, background: "#d97706" }}
                                        >
                                            Needs Revision
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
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

const inputStyle = {
    padding: "9px 12px",
    borderRadius: 8,
    border: "1px solid #d1d5db",
    fontSize: 13.5,
    color: "#0f172a",
    background: "#ffffff",
};

const labelStyle = {
    display: "block",
    fontSize: 12,
    fontWeight: 600,
    color: "#334155",
    marginBottom: 4,
};

const primaryBtnStyle = {
    padding: "9px 16px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
};

const secondaryBtnStyle = {
    padding: "8px 14px",
    background: "#ffffff",
    color: "#0f172a",
    border: "1px solid #d1d5db",
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
};

const alertStyle = {
    padding: "12px 16px",
    borderRadius: 10,
    border: "1px solid",
    fontSize: 13,
};

const thStyle = {
    padding: "11px 12px",
    textAlign: "left",
    fontWeight: 600,
    fontSize: 11.5,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    color: "#64748b",
};

const tdStyle = { padding: "12px", textAlign: "left", color: "#0f172a" };