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

    // Add / Edit Employee modal-card state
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
    const linkedAccountsCount = employees.filter((e) => e.hasLoginAccount).length;

    return (
        <div style={{ display: "grid", gap: 20, color: "#0f172a", textAlign: "left" }}>
            {/* Page Header & Tab Switcher */}
            <div
                style={{
                    ...cardStyle,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 14,
                }}
            >
                <div>
                    <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 700 }}>
                        Workforce & Shift Administration
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#475569" }}>
                        Tenant #{user?.companyId} • {activeCount} active employee{activeCount === 1 ? "" : "s"} •{" "}
                        {linkedAccountsCount} login account{linkedAccountsCount === 1 ? "" : "s"} linked
                    </p>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                    <button
                        onClick={() => setActiveTab("employees")}
                        style={activeTab === "employees" ? primaryBtnStyle : secondaryBtnStyle}
                    >
                        Employees ({employees.length})
                    </button>
                    <button
                        onClick={() => setActiveTab("shifts")}
                        style={activeTab === "shifts" ? primaryBtnStyle : secondaryBtnStyle}
                    >
                        Work Shifts ({shifts.length})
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

            {/* ==================== TAB 1: EMPLOYEES ==================== */}
            {activeTab === "employees" && (
                <>
                    {/* Add / Edit Employee Form */}
                    {showEmpForm && canManage && (
                        <div style={cardStyle}>
                            <h3 style={{ margin: "0 0 14px", fontSize: 16 }}>
                                {editingEmpId ? "Edit Employee Profile" : "Onboard New Employee"}
                            </h3>
                            <form
                                onSubmit={handleSaveEmployee}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                                    gap: 12,
                                }}
                            >
                                <input
                                    value={empForm.employeeCode}
                                    onChange={(e) => setEmpForm({ ...empForm, employeeCode: e.target.value })}
                                    placeholder="Employee Code (e.g. EMP001) *"
                                    required
                                    style={inputStyle}
                                />
                                <input
                                    value={empForm.firstName}
                                    onChange={(e) => setEmpForm({ ...empForm, firstName: e.target.value })}
                                    placeholder="First Name *"
                                    required
                                    style={inputStyle}
                                />
                                <input
                                    value={empForm.lastName}
                                    onChange={(e) => setEmpForm({ ...empForm, lastName: e.target.value })}
                                    placeholder="Last Name"
                                    style={inputStyle}
                                />
                                <input
                                    type="email"
                                    value={empForm.email}
                                    onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                                    placeholder="Work Email *"
                                    required
                                    style={inputStyle}
                                />
                                <input
                                    value={empForm.phone}
                                    onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                                    placeholder="Phone (+91 9876543210)"
                                    style={inputStyle}
                                />
                                <input
                                    value={empForm.department}
                                    onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                                    placeholder="Department (e.g. Engineering)"
                                    style={inputStyle}
                                />
                                <input
                                    value={empForm.designation}
                                    onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                                    placeholder="Designation (e.g. Developer)"
                                    style={inputStyle}
                                />
                                <input
                                    type="date"
                                    value={empForm.joiningDate}
                                    onChange={(e) => setEmpForm({ ...empForm, joiningDate: e.target.value })}
                                    style={inputStyle}
                                />
                                <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: 8 }}>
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
                            <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>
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
                                    placeholder="Initial Password (8-72 chars) *"
                                    style={{ ...inputStyle, minWidth: 230, background: "#fff" }}
                                />
                                <select
                                    value={accountForm.role}
                                    onChange={(e) => setAccountForm({ ...accountForm, role: e.target.value })}
                                    style={{ ...inputStyle, background: "#fff" }}
                                >
                                    <option value="EMPLOYEE">EMPLOYEE</option>
                                    <option value="TEAM_LEADER">TEAM_LEADER</option>
                                    {hasRole("COMPANY_ADMIN") && <option value="HR_MANAGER">HR_MANAGER</option>}
                                </select>
                                <button type="submit" disabled={creatingAccount} style={primaryBtnStyle}>
                                    {creatingAccount ? "Creating..." : "Create & Link Account"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAccountTarget(null)}
                                    style={secondaryBtnStyle}
                                >
                                    Cancel
                                </button>
                            </form>
                        </div>
                    )}

                    {/* Employee Directory Card */}
                    <div style={cardStyle}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: 12,
                                marginBottom: 16,
                            }}
                        >
                            <div style={{ display: "flex", gap: 10, flex: 1, flexWrap: "wrap" }}>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search by code, name, email, department..."
                                    style={{ ...inputStyle, flex: 1, minWidth: 220 }}
                                />
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    style={inputStyle}
                                >
                                    <option value="ALL">All Statuses</option>
                                    <option value="ACTIVE">ACTIVE</option>
                                    <option value="INACTIVE">INACTIVE</option>
                                </select>
                            </div>

                            {canManage && (
                                <button onClick={openCreateEmployee} style={primaryBtnStyle}>
                                    {showEmpForm && !editingEmpId ? "Close Form" : "+ Add Employee"}
                                </button>
                            )}
                        </div>

                        {loadingEmps ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>Loading employees...</p>
                        ) : filteredEmployees.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>No employees found.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                                        <th style={thStyle}>Code</th>
                                        <th style={thStyle}>Name</th>
                                        <th style={thStyle}>Email</th>
                                        <th style={thStyle}>Department / Role</th>
                                        <th style={thStyle}>Login Account</th>
                                        <th style={thStyle}>Status</th>
                                        {canManage && <th style={thStyle}>Actions</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {filteredEmployees.map((emp) => (
                                        <tr key={emp.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={{ ...tdStyle, fontWeight: 600 }}>{emp.employeeCode}</td>
                                            <td style={tdStyle}>
                                                {[emp.firstName, emp.lastName].filter(Boolean).join(" ")}
                                            </td>
                                            <td style={tdStyle}>{emp.email}</td>
                                            <td style={tdStyle}>
                                                {[emp.department, emp.designation].filter(Boolean).join(" • ") || "—"}
                                            </td>
                                            <td style={tdStyle}>
                                                {emp.hasLoginAccount ? (
                                                    <span style={{ color: "#15803d", fontWeight: 600, fontSize: 12 }}>
                              Linked (User #{emp.userId})
                            </span>
                                                ) : canManage ? (
                                                    <button
                                                        onClick={() => setAccountTarget(emp)}
                                                        style={{ ...secondaryBtnStyle, fontSize: 12, padding: "4px 8px" }}
                                                    >
                                                        + Create Login
                                                    </button>
                                                ) : (
                                                    <span style={{ color: "#64748b", fontSize: 12 }}>Not linked</span>
                                                )}
                                            </td>
                                            <td style={tdStyle}>
                          <span
                              style={{
                                  padding: "3px 8px",
                                  borderRadius: 999,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  background: emp.status === "ACTIVE" ? "#dcfce7" : "#f1f5f9",
                                  color: emp.status === "ACTIVE" ? "#166534" : "#475569",
                              }}
                          >
                            {emp.status}
                          </span>
                                            </td>
                                            {canManage && (
                                                <td style={{ ...tdStyle, display: "flex", gap: 6 }}>
                                                    <button
                                                        onClick={() => openEditEmployee(emp)}
                                                        style={{ ...secondaryBtnStyle, fontSize: 12, padding: "4px 9px" }}
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() => handleStatusToggle(emp)}
                                                        style={{ ...secondaryBtnStyle, fontSize: 12, padding: "4px 9px" }}
                                                    >
                                                        {emp.status === "ACTIVE" ? "Deactivate" : "Activate"}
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

            {/* ==================== TAB 2: WORK SHIFTS ==================== */}
            {activeTab === "shifts" && (
                <>
                    {showShiftForm && canManage && (
                        <div style={cardStyle}>
                            <h3 style={{ margin: "0 0 14px", fontSize: 16 }}>
                                {editingShiftId ? "Edit Work Shift" : "Create Work Shift"}
                            </h3>
                            <form
                                onSubmit={handleSaveShift}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                                    gap: 12,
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
                                        onChange={(e) =>
                                            setShiftForm({ ...shiftForm, gracePeriodMinutes: e.target.value })
                                        }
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
                                        onChange={(e) =>
                                            setShiftForm({ ...shiftForm, requiredWorkMinutes: e.target.value })
                                        }
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Status</label>
                                    <select
                                        value={shiftForm.active ? "true" : "false"}
                                        onChange={(e) =>
                                            setShiftForm({ ...shiftForm, active: e.target.value === "true" })
                                        }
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

                    <div style={cardStyle}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: 14,
                            }}
                        >
                            <h3 style={{ margin: 0, fontSize: 16 }}>Company Shift Schedules</h3>
                            {canManage && (
                                <button onClick={openCreateShift} style={primaryBtnStyle}>
                                    {showShiftForm && !editingShiftId ? "Close Form" : "+ Add Shift"}
                                </button>
                            )}
                        </div>

                        {loadingShifts ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>Loading shifts...</p>
                        ) : shifts.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>
                                No shifts configured yet. Create a shift so employees can clock in.
                            </p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                                        <th style={thStyle}>ID</th>
                                        <th style={thStyle}>Shift Name</th>
                                        <th style={thStyle}>Timing</th>
                                        <th style={thStyle}>Grace Period</th>
                                        <th style={thStyle}>Required Work</th>
                                        <th style={thStyle}>Status</th>
                                        {canManage && <th style={thStyle}>Actions</th>}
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
                                  padding: "3px 8px",
                                  borderRadius: 999,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  background: s.active ? "#dcfce7" : "#f1f5f9",
                                  color: s.active ? "#166534" : "#475569",
                              }}
                          >
                            {s.active ? "ACTIVE" : "INACTIVE"}
                          </span>
                                            </td>
                                            {canManage && (
                                                <td style={tdStyle}>
                                                    <button
                                                        onClick={() => openEditShift(s)}
                                                        style={{ ...secondaryBtnStyle, fontSize: 12, padding: "4px 10px" }}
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