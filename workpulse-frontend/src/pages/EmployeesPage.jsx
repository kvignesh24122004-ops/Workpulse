import { useEffect, useState } from "react";
import api from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

const INITIAL_EMP_FORM = {
    employeeCode: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    department: "",
    designation: "",
    joiningDate: "",
};

const INITIAL_SHIFT_FORM = {
    shiftName: "",
    startTime: "09:00",
    endTime: "18:00",
    gracePeriodMinutes: 10,
    requiredWorkMinutes: 480,
    active: true,
};

export default function EmployeesPage() {
    const { user, hasRole } = useAuth();
    const [activeTab, setActiveTab] = useState("employees");

    // Employees state
    const [employees, setEmployees] = useState([]);
    const [loadingEmps, setLoadingEmps] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    // Add / Edit Employee card state
    const [showEmpForm, setShowEmpForm] = useState(false);
    const [editingEmpId, setEditingEmpId] = useState(null);
    const [empForm, setEmpForm] = useState(INITIAL_EMP_FORM);
    const [savingEmp, setSavingEmp] = useState(false);

    // Create Login Account panel state
    const [accountTarget, setAccountTarget] = useState(null);
    const [accountForm, setAccountForm] = useState({ password: "", role: "EMPLOYEE" });
    const [creatingAccount, setCreatingAccount] = useState(false);

    // Shifts state
    const [shifts, setShifts] = useState([]);
    const [loadingShifts, setLoadingShifts] = useState(true);
    const [showShiftForm, setShowShiftForm] = useState(false);
    const [editingShiftId, setEditingShiftId] = useState(null);
    const [shiftForm, setShiftForm] = useState(INITIAL_SHIFT_FORM);
    const [savingShift, setSavingShift] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const canManage = hasRole("COMPANY_ADMIN", "HR_MANAGER");

    const loadEmployees = async () => {
        setLoadingEmps(true);
        try {
            const res = await api.get("/employees");
            setEmployees(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load employees");
        } finally {
            setLoadingEmps(false);
        }
    };

    const loadShifts = async () => {
        setLoadingShifts(true);
        try {
            const res = await api.get("/shifts");
            setShifts(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load company shifts");
        } finally {
            setLoadingShifts(false);
        }
    };

    useEffect(() => {
        loadEmployees();
        loadShifts();
    }, []);

    // --- Employee Handlers ---
    const openCreateEmployee = () => {
        setEditingEmpId(null);
        setEmpForm(INITIAL_EMP_FORM);
        setShowEmpForm((prev) => !prev);
        setError("");
        setSuccess("");
    };

    const openEditEmployee = (emp) => {
        setEditingEmpId(emp.id);
        setEmpForm({
            employeeCode: emp.employeeCode || "",
            firstName: emp.firstName || "",
            lastName: emp.lastName || "",
            email: emp.email || "",
            phone: emp.phone || "",
            department: emp.department || "",
            designation: emp.designation || "",
            joiningDate: emp.joiningDate || "",
        });
        setShowEmpForm(true);
        setError("");
        setSuccess("");
    };

    const handleSaveEmployee = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setSavingEmp(true);
        try {
            const payload = {
                ...empForm,
                joiningDate: empForm.joiningDate || null,
            };
            if (editingEmpId) {
                await api.put(`/employees/${editingEmpId}`, payload);
                setSuccess(`Updated ${empForm.firstName} (${empForm.employeeCode}).`);
            } else {
                await api.post("/employees", payload);
                setSuccess(`Added employee ${empForm.firstName} (${empForm.employeeCode}).`);
            }
            setEmpForm(INITIAL_EMP_FORM);
            setEditingEmpId(null);
            setShowEmpForm(false);
            await loadEmployees();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to save employee. Check duplicate code/email or plan limits."
            );
        } finally {
            setSavingEmp(false);
        }
    };

    const handleStatusToggle = async (emp) => {
        setError("");
        setSuccess("");
        const action = emp.status === "ACTIVE" ? "deactivate" : "activate";
        try {
            await api.patch(`/employees/${emp.id}/${action}`);
            setSuccess(`Employee ${emp.firstName} ${action}d.`);
            await loadEmployees();
        } catch (err) {
            setError(err.response?.data?.message || `Failed to ${action} employee`);
        }
    };

    const handleCreateAccount = async (e) => {
        e.preventDefault();
        if (!accountTarget) return;
        setError("");
        setSuccess("");
        setCreatingAccount(true);
        try {
            await api.post(`/employees/${accountTarget.id}/create-account`, accountForm);
            setSuccess(`Login account created for ${accountTarget.email} (${accountForm.role}).`);
            setAccountTarget(null);
            setAccountForm({ password: "", role: "EMPLOYEE" });
            await loadEmployees();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to create login account");
        } finally {
            setCreatingAccount(false);
        }
    };

    // --- Shift Handlers ---
    const openCreateShift = () => {
        setEditingShiftId(null);
        setShiftForm(INITIAL_SHIFT_FORM);
        setShowShiftForm((prev) => !prev);
        setError("");
        setSuccess("");
    };

    const openEditShift = (shift) => {
        setEditingShiftId(shift.id);
        setShiftForm({
            shiftName: shift.shiftName || "",
            startTime: (shift.startTime || "09:00").slice(0, 5),
            endTime: (shift.endTime || "18:00").slice(0, 5),
            gracePeriodMinutes: shift.gracePeriodMinutes ?? 10,
            requiredWorkMinutes: shift.requiredWorkMinutes ?? 480,
            active: shift.active ?? true,
        });
        setShowShiftForm(true);
        setError("");
        setSuccess("");
    };

    const handleSaveShift = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setSavingShift(true);
        try {
            const payload = {
                shiftName: shiftForm.shiftName,
                startTime: shiftForm.startTime.length === 5 ? `${shiftForm.startTime}:00` : shiftForm.startTime,
                endTime: shiftForm.endTime.length === 5 ? `${shiftForm.endTime}:00` : shiftForm.endTime,
                gracePeriodMinutes: Number(shiftForm.gracePeriodMinutes),
                requiredWorkMinutes: Number(shiftForm.requiredWorkMinutes),
                active: Boolean(shiftForm.active),
            };
            if (editingShiftId) {
                await api.put(`/shifts/${editingShiftId}`, payload);
                setSuccess(`Shift "${shiftForm.shiftName}" updated.`);
            } else {
                await api.post("/shifts", payload);
                setSuccess(`Shift "${shiftForm.shiftName}" created.`);
            }
            setShiftForm(INITIAL_SHIFT_FORM);
            setEditingShiftId(null);
            setShowShiftForm(false);
            await loadShifts();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to save shift configuration.");
        } finally {
            setSavingShift(false);
        }
    };

    const filteredEmployees = employees.filter((emp) => {
        const matchesStatus = statusFilter === "ALL" || emp.status === statusFilter;
        const q = search.trim().toLowerCase();
        if (!q) return matchesStatus;
        return (
            matchesStatus &&
            [
                emp.employeeCode,
                emp.firstName,
                emp.lastName,
                emp.email,
                emp.department,
                emp.designation,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q)
        );
    });

    const activeCount = employees.filter((e) => e.status === "ACTIVE").length;
    const inactiveCount = employees.length - activeCount;
    const linkedAccountsCount = employees.filter((e) => e.hasLoginAccount).length;

    return (
        <div style={{ display: "grid", gap: 20, color: "#0f172a", textAlign: "left" }}>
            {/* Top Header & Primary Action */}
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
                        Employees Directory
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
                        Tenant #{user?.companyId} • Manage workforce profiles, login accounts, and shift schedules
                    </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ display: "flex", background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: 9, padding: 3, gap: 4 }}>
                        <button
                            onClick={() => setActiveTab("employees")}
                            style={activeTab === "employees" ? activePillTab : inactivePillTab}
                        >
                            Employees ({employees.length})
                        </button>
                        <button
                            onClick={() => setActiveTab("shifts")}
                            style={activeTab === "shifts" ? activePillTab : inactivePillTab}
                        >
                            Work Shifts ({shifts.length})
                        </button>
                    </div>

                    {canManage && activeTab === "employees" && (
                        <button onClick={openCreateEmployee} style={primaryBtnStyle}>
                            {showEmpForm && !editingEmpId ? "Close Form" : "+ Add Employee"}
                        </button>
                    )}
                    {canManage && activeTab === "shifts" && (
                        <button onClick={openCreateShift} style={primaryBtnStyle}>
                            {showShiftForm && !editingShiftId ? "Close Form" : "+ Add Shift"}
                        </button>
                    )}
                </div>
            </div>

            {/* 4 KPI Stat Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16 }}>
                <StatCard icon="👥" iconBg="#eff6ff" iconColor="#2563eb" label="Total Employees" value={employees.length} />
                <StatCard icon="✔" iconBg="#dcfce7" iconColor="#15803d" label="Active Roster" value={activeCount} />
                <StatCard icon="🔐" iconBg="#f5f3ff" iconColor="#7c3aed" label="Linked Logins" value={linkedAccountsCount} />
                <StatCard icon="🕒" iconBg="#fef3c7" iconColor="#b45309" label="Inactive / Shifts" value={`${inactiveCount} / ${shifts.length}`} />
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

            {/* ==================== TAB 1: EMPLOYEES ==================== */}
            {activeTab === "employees" && (
                <>
                    {/* Add / Edit Employee Form Card */}
                    {showEmpForm && canManage && (
                        <div style={cardStyle}>
                            <div style={sectionHeaderStyle}>
                                <span>{editingEmpId ? "EDIT EMPLOYEE PROFILE" : "ONBOARD NEW EMPLOYEE"}</span>
                            </div>
                            <form
                                onSubmit={handleSaveEmployee}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                                    gap: 14,
                                }}
                            >
                                <div>
                                    <label style={labelStyle}>Employee Code *</label>
                                    <input
                                        value={empForm.employeeCode}
                                        onChange={(e) => setEmpForm({ ...empForm, employeeCode: e.target.value })}
                                        placeholder="e.g. EMP001"
                                        required
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>First Name *</label>
                                    <input
                                        value={empForm.firstName}
                                        onChange={(e) => setEmpForm({ ...empForm, firstName: e.target.value })}
                                        placeholder="First name"
                                        required
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Last Name</label>
                                    <input
                                        value={empForm.lastName}
                                        onChange={(e) => setEmpForm({ ...empForm, lastName: e.target.value })}
                                        placeholder="Last name"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Work Email *</label>
                                    <input
                                        type="email"
                                        value={empForm.email}
                                        onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                                        placeholder="name@company.com"
                                        required
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Phone</label>
                                    <input
                                        value={empForm.phone}
                                        onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                                        placeholder="+91 9876543210"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Department</label>
                                    <input
                                        value={empForm.department}
                                        onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                                        placeholder="Engineering"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Designation</label>
                                    <input
                                        value={empForm.designation}
                                        onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                                        placeholder="Developer"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Joining Date</label>
                                    <input
                                        type="date"
                                        value={empForm.joiningDate}
                                        onChange={(e) => setEmpForm({ ...empForm, joiningDate: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 4 }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowEmpForm(false);
                                            setEditingEmpId(null);
                                        }}
                                        style={secondaryBtnStyle}
                                    >
                                        Cancel
                                    </button>
                                    <button type="submit" disabled={savingEmp} style={primaryBtnStyle}>
                                        {savingEmp ? "Saving..." : editingEmpId ? "Update Employee" : "Save Employee"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Create Login Account Panel */}
                    {accountTarget && canManage && (
                        <div style={{ ...cardStyle, borderColor: "#93c5fd", background: "#eff6ff" }}>
                            <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
                                Create Login Account for {accountTarget.firstName} ({accountTarget.email})
                            </h3>
                            <form
                                onSubmit={handleCreateAccount}
                                style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}
                            >
                                <input
                                    type="password"
                                    minLength={8}
                                    maxLength={72}
                                    required
                                    value={accountForm.password}
                                    onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                                    placeholder="Initial Password (8–72 chars) *"
                                    style={{ ...inputStyle, minWidth: 240 }}
                                />
                                <select
                                    value={accountForm.role}
                                    onChange={(e) => setAccountForm({ ...accountForm, role: e.target.value })}
                                    style={inputStyle}
                                >
                                    <option value="EMPLOYEE">EMPLOYEE</option>
                                    <option value="TEAM_LEADER">TEAM_LEADER</option>
                                    {hasRole("COMPANY_ADMIN") && <option value="HR_MANAGER">HR_MANAGER</option>}
                                </select>
                                <button type="submit" disabled={creatingAccount} style={primaryBtnStyle}>
                                    {creatingAccount ? "Creating..." : "Create & Link Account"}
                                </button>
                                <button type="button" onClick={() => setAccountTarget(null)} style={secondaryBtnStyle}>
                                    Cancel
                                </button>
                            </form>
                        </div>
                    )}

                    {/* Employees Directory Table */}
                    <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: 12,
                                padding: "16px 20px",
                                borderBottom: "1px solid #e5e7eb",
                            }}
                        >
                            <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
                                Workforce Roster
                            </div>
                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search name, code, email..."
                                    style={{ ...inputStyle, width: 240, background: "#f8fafc" }}
                                />
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    style={{ ...inputStyle, background: "#f8fafc" }}
                                >
                                    <option value="ALL">All Statuses</option>
                                    <option value="ACTIVE">ACTIVE</option>
                                    <option value="INACTIVE">INACTIVE</option>
                                </select>
                            </div>
                        </div>

                        {loadingEmps ? (
                            <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>Loading employees...</p>
                        ) : filteredEmployees.length === 0 ? (
                            <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>No employees found.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                                        <th style={thStyle}>Employee Name</th>
                                        <th style={thStyle}>Code</th>
                                        <th style={thStyle}>Department</th>
                                        <th style={thStyle}>Email</th>
                                        <th style={thStyle}>Login</th>
                                        <th style={thStyle}>Status</th>
                                        {canManage && <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {filteredEmployees.map((emp) => {
                                        const fullName = [emp.firstName, emp.lastName].filter(Boolean).join(" ") || "Unnamed";
                                        const initials = fullName
                                            .split(" ")
                                            .slice(0, 2)
                                            .map((n) => n.charAt(0).toUpperCase())
                                            .join("");
                                        return (
                                            <tr key={emp.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                                <td style={tdStyle}>
                                                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                        <div
                                                            style={{
                                                                width: 34,
                                                                height: 34,
                                                                borderRadius: 999,
                                                                background: "#eff6ff",
                                                                color: "#452d5c",
                                                                display: "grid",
                                                                placeItems: "center",
                                                                fontWeight: 700,
                                                                fontSize: 12,
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {initials}
                                                        </div>
                                                        <div>
                                                            <div style={{ fontWeight: 600, color: "#0f172a" }}>{fullName}</div>
                                                            <div style={{ fontSize: 11.5, color: "#64748b" }}>
                                                                {emp.designation || "Team Member"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td style={{ ...tdStyle, fontFamily: "monospace", fontWeight: 600 }}>
                                                    {emp.employeeCode}
                                                </td>
                                                <td style={tdStyle}>{emp.department || "—"}</td>
                                                <td style={{ ...tdStyle, color: "#475569" }}>{emp.email}</td>
                                                <td style={tdStyle}>
                                                    {emp.hasLoginAccount ? (
                                                        <span
                                                            style={{
                                                                padding: "3px 9px",
                                                                borderRadius: 999,
                                                                fontSize: 11,
                                                                fontWeight: 600,
                                                                background: "#eff6ff",
                                                                color: "#452d5c",
                                                            }}
                                                        >
                                                                User #{emp.userId}
                                                            </span>
                                                    ) : canManage ? (
                                                        <button
                                                            onClick={() => setAccountTarget(emp)}
                                                            style={{ ...secondaryBtnStyle, fontSize: 11.5, padding: "4px 9px" }}
                                                        >
                                                            + Create Login
                                                        </button>
                                                    ) : (
                                                        <span style={{ color: "#94a3b8", fontSize: 12 }}>Not linked</span>
                                                    )}
                                                </td>
                                                <td style={tdStyle}>
                                                        <span
                                                            style={{
                                                                padding: "3px 9px",
                                                                borderRadius: 999,
                                                                fontSize: 11,
                                                                fontWeight: 700,
                                                                background: emp.status === "ACTIVE" ? "#dcfce7" : "#f1f5f9",
                                                                color: emp.status === "ACTIVE" ? "#15803d" : "#475569",
                                                            }}
                                                        >
                                                            {emp.status}
                                                        </span>
                                                </td>
                                                {canManage && (
                                                    <td style={{ ...tdStyle, textAlign: "right" }}>
                                                        <div style={{ display: "inline-flex", gap: 6 }}>
                                                            <button
                                                                onClick={() => openEditEmployee(emp)}
                                                                style={{ ...secondaryBtnStyle, fontSize: 12, padding: "5px 10px" }}
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                onClick={() => handleStatusToggle(emp)}
                                                                style={{ ...secondaryBtnStyle, fontSize: 12, padding: "5px 10px" }}
                                                            >
                                                                {emp.status === "ACTIVE" ? "Deactivate" : "Activate"}
                                                            </button>
                                                        </div>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* ==================== TAB 2: WORK SHIFTS ==================== */}
            {activeTab === "shifts" && (
                <>
                    {showShiftForm && canManage && (
                        <div style={cardStyle}>
                            <div style={sectionHeaderStyle}>
                                <span>{editingShiftId ? "EDIT WORK SHIFT" : "CREATE WORK SHIFT"}</span>
                            </div>
                            <form
                                onSubmit={handleSaveShift}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                                    gap: 14,
                                }}
                            >
                                <div>
                                    <label style={labelStyle}>Shift Name *</label>
                                    <input
                                        required
                                        value={shiftForm.shiftName}
                                        onChange={(e) => setShiftForm({ ...shiftForm, shiftName: e.target.value })}
                                        placeholder="e.g. General Shift"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Start Time *</label>
                                    <input
                                        type="time"
                                        required
                                        value={shiftForm.startTime}
                                        onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>End Time *</label>
                                    <input
                                        type="time"
                                        required
                                        value={shiftForm.endTime}
                                        onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Grace Period (mins)</label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={180}
                                        required
                                        value={shiftForm.gracePeriodMinutes}
                                        onChange={(e) => setShiftForm({ ...shiftForm, gracePeriodMinutes: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Required Work (mins)</label>
                                    <input
                                        type="number"
                                        min={60}
                                        max={1440}
                                        required
                                        value={shiftForm.requiredWorkMinutes}
                                        onChange={(e) => setShiftForm({ ...shiftForm, requiredWorkMinutes: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Status</label>
                                    <select
                                        value={shiftForm.active ? "true" : "false"}
                                        onChange={(e) => setShiftForm({ ...shiftForm, active: e.target.value === "true" })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    >
                                        <option value="true">Active</option>
                                        <option value="false">Inactive</option>
                                    </select>
                                </div>
                                <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowShiftForm(false);
                                            setEditingShiftId(null);
                                        }}
                                        style={secondaryBtnStyle}
                                    >
                                        Cancel
                                    </button>
                                    <button type="submit" disabled={savingShift} style={primaryBtnStyle}>
                                        {savingShift ? "Saving..." : editingShiftId ? "Update Shift" : "Create Shift"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
                        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e5e7eb", fontSize: 15, fontWeight: 700 }}>
                            Company Shift Schedules
                        </div>

                        {loadingShifts ? (
                            <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>Loading shifts...</p>
                        ) : shifts.length === 0 ? (
                            <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>
                                No shifts configured yet. Create a shift so employees can clock in.
                            </p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                                        <th style={thStyle}>ID</th>
                                        <th style={thStyle}>Shift Name</th>
                                        <th style={thStyle}>Timing</th>
                                        <th style={thStyle}>Grace Period</th>
                                        <th style={thStyle}>Required Work</th>
                                        <th style={thStyle}>Status</th>
                                        {canManage && <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {shifts.map((s) => (
                                        <tr key={s.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={tdStyle}>#{s.id}</td>
                                            <td style={{ ...tdStyle, fontWeight: 600 }}>{s.shiftName}</td>
                                            <td style={tdStyle}>
                                                {s.startTime} — {s.endTime}
                                            </td>
                                            <td style={tdStyle}>{s.gracePeriodMinutes} mins</td>
                                            <td style={tdStyle}>{s.requiredWorkMinutes} mins</td>
                                            <td style={tdStyle}>
                                                    <span
                                                        style={{
                                                            padding: "3px 9px",
                                                            borderRadius: 999,
                                                            fontSize: 11,
                                                            fontWeight: 700,
                                                            background: s.active ? "#dcfce7" : "#f1f5f9",
                                                            color: s.active ? "#15803d" : "#475569",
                                                        }}
                                                    >
                                                        {s.active ? "ACTIVE" : "INACTIVE"}
                                                    </span>
                                            </td>
                                            {canManage && (
                                                <td style={{ ...tdStyle, textAlign: "right" }}>
                                                    <button
                                                        onClick={() => openEditShift(s)}
                                                        style={{ ...secondaryBtnStyle, fontSize: 12, padding: "5px 10px" }}
                                                    >
                                                        Edit
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}

function StatCard({ icon, iconBg, iconColor, label, value }) {
    return (
        <div
            style={{
                ...cardStyle,
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "16px 18px",
            }}
        >
            <div
                style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    background: iconBg,
                    color: iconColor,
                    display: "grid",
                    placeItems: "center",
                    fontSize: 18,
                    flexShrink: 0,
                }}
            >
                {icon}
            </div>
            <div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    {label}
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", lineHeight: 1.2, marginTop: 2 }}>
                    {value}
                </div>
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

const sectionHeaderStyle = {
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.06em",
    color: "#334155",
    marginBottom: 16,
    paddingBottom: 10,
    borderBottom: "1px solid #f1f5f9",
};

const activePillTab = {
    padding: "6px 14px",
    borderRadius: 7,
    border: "none",
    background: "#452d5c",
    color: "#ffffff",
    fontSize: 12.5,
    fontWeight: 600,
    cursor: "pointer",
};

const inactivePillTab = {
    padding: "6px 14px",
    borderRadius: 7,
    border: "none",
    background: "transparent",
    color: "#475569",
    fontSize: 12.5,
    fontWeight: 600,
    cursor: "pointer",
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
    marginBottom: 5,
};

const primaryBtnStyle = {
    padding: "9px 16px",
    background: "#452d5c",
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
    padding: "11px 16px",
    textAlign: "left",
    fontWeight: 600,
    fontSize: 11.5,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    color: "#64748b",
};

const tdStyle = { padding: "12px 16px", textAlign: "left", color: "#0f172a" };