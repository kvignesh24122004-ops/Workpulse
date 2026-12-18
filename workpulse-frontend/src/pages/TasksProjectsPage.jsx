import { useEffect, useState } from "react";
import api from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

const INITIAL_PROJECT_FORM = {
    projectName: "",
    description: "",
    projectManagerId: "",
    startDate: new Date().toISOString().slice(0, 10),
    deadline: "",
};

const INITIAL_TASK_FORM = {
    title: "",
    description: "",
    assignedTo: "",
    priority: "MEDIUM",
    startDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
};

export default function TasksProjectsPage() {
    const { user, hasRole } = useAuth();
    const [activeTab, setActiveTab] = useState("tasks");

    // Lookup lists
    const [employees, setEmployees] = useState([]);
    const [projects, setProjects] = useState([]);
    const [myProjectMemberships, setMyProjectMemberships] = useState([]);
    const [projectReports, setProjectReports] = useState([]);
    const [taskReports, setTaskReports] = useState([]);

    // Tasks state
    const [myTasks, setMyTasks] = useState([]);
    const [companyTasks, setCompanyTasks] = useState([]);
    const [taskScope, setTaskScope] = useState("my");
    const [taskForm, setTaskForm] = useState(INITIAL_TASK_FORM);
    const [showTaskForm, setShowTaskForm] = useState(false);

    // Task inline interactions (progress, comments, attachments, review)
    const [progressEdits, setProgressEdits] = useState({});
    const [commentInputs, setCommentInputs] = useState({});
    const [commentsByTask, setCommentsByTask] = useState({});
    const [attachmentsByTask, setAttachmentsByTask] = useState({});
    const [expandedTaskId, setExpandedTaskId] = useState(null);
    const [reviewInputs, setReviewInputs] = useState({});
    const [uploadingTaskId, setUploadingTaskId] = useState(null);

    // Projects, Members, Milestones & Task Mapping state
    const [showProjectForm, setShowProjectForm] = useState(false);
    const [projectForm, setProjectForm] = useState(INITIAL_PROJECT_FORM);
    const [selectedProjectId, setSelectedProjectId] = useState("");
    const [projectMembers, setProjectMembers] = useState([]);
    const [projectMilestones, setProjectMilestones] = useState([]);
    const [memberForm, setMemberForm] = useState({ userId: "", role: "MEMBER" });
    const [milestoneForm, setMilestoneForm] = useState({
        milestoneName: "",
        description: "",
        targetDate: "",
    });
    const [mapTaskId, setMapTaskId] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const canManageProjects = hasRole("COMPANY_ADMIN", "HR_MANAGER", "TEAM_LEADER");

    const loadProjectDetails = async (projId) => {
        if (!projId) {
            setProjectMembers([]);
            setProjectMilestones([]);
            return;
        }
        const [memRes, milRes] = await Promise.all([
            api.get(`/projects/${projId}/members`).catch(() => null),
            api.get(`/projects/${projId}/milestones`).catch(() => null),
        ]);
        setProjectMembers(Array.isArray(memRes?.data) ? memRes.data : []);
        setProjectMilestones(Array.isArray(milRes?.data) ? milRes.data : []);
    };

    const loadAll = async () => {
        setLoading(true);
        setError("");
        try {
            const [
                myTasksRes,
                compTasksRes,
                compProjRes,
                myProjRes,
                projRepRes,
                taskRepRes,
                empRes,
            ] = await Promise.all([
                api.get("/tasks/my").catch(() => null),
                canManageProjects ? api.get("/tasks/company").catch(() => null) : Promise.resolve(null),
                user?.companyId && canManageProjects
                    ? api.get(`/projects/company/${user.companyId}`).catch(() => null)
                    : Promise.resolve(null),
                api.get("/projects/my").catch(() => null),
                api.get("/reports/projects").catch(() => null),
                api.get("/reports/tasks").catch(() => null),
                canManageProjects ? api.get("/employees").catch(() => null) : Promise.resolve(null),
            ]);

            const myList = Array.isArray(myTasksRes?.data) ? myTasksRes.data : [];
            const compList = Array.isArray(compTasksRes?.data) ? compTasksRes.data : [];
            setMyTasks(myList);
            setCompanyTasks(compList);
            if (compList.length > 0 && !mapTaskId) {
                setMapTaskId(String(compList[0].id));
            }

            const myProjList = Array.isArray(myProjRes?.data) ? myProjRes.data : [];
            setMyProjectMemberships(myProjList);

            const rawCompanyProjects = Array.isArray(compProjRes?.data) ? compProjRes.data : [];
            const derivedMyProjects = myProjList
                .map((m) => m.project || (m.projectId ? { id: m.projectId, projectName: m.projectName || `Project #${m.projectId}` } : null))
                .filter(Boolean);

            const projList = rawCompanyProjects.length > 0 ? rawCompanyProjects : derivedMyProjects;
            setProjects(projList);

            const activeProjId = selectedProjectId || (projList[0]?.id ? String(projList[0].id) : "");
            if (activeProjId) {
                setSelectedProjectId(activeProjId);
                await loadProjectDetails(activeProjId);
            }

            setProjectReports(Array.isArray(projRepRes?.data) ? projRepRes.data : []);
            setTaskReports(Array.isArray(taskRepRes?.data) ? taskRepRes.data : []);

            const empList = Array.isArray(empRes?.data) ? empRes.data : [];
            setEmployees(empList);
            if (empList.length > 0) {
                const defaultAssignee = empList.find((e) => e.userId != null) || empList[0];
                const defaultId = String(defaultAssignee.userId ?? defaultAssignee.id);
                setTaskForm((prev) => ({ ...prev, assignedTo: prev.assignedTo || defaultId }));
                setProjectForm((prev) => ({
                    ...prev,
                    projectManagerId: prev.projectManagerId || defaultId,
                }));
                setMemberForm((prev) => ({ ...prev, userId: prev.userId || defaultId }));
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, [user]);

    const handleSelectProject = async (projId) => {
        setSelectedProjectId(projId);
        await loadProjectDetails(projId);
    };

    const runAction = async (fn, successMsg) => {
        setError("");
        setSuccess("");
        try {
            await fn();
            if (successMsg) setSuccess(successMsg);
            await loadAll();
        } catch (err) {
            setError(err.response?.data?.message || "Action failed");
        }
    };

    // --- Task Handlers ---
    const handleCreateTask = (e) => {
        e.preventDefault();
        runAction(async () => {
            await api.post("/tasks", {
                title: taskForm.title,
                description: taskForm.description || null,
                assignedTo: Number(taskForm.assignedTo),
                priority: taskForm.priority,
                startDate: taskForm.startDate || null,
                dueDate: taskForm.dueDate || null,
            });
            setTaskForm(INITIAL_TASK_FORM);
            setShowTaskForm(false);
        }, `Task "${taskForm.title}" created.`);
    };

    const handleUpdateProgress = (task) => {
        const rawVal = progressEdits[task.id] ?? task.progressPercentage ?? task.progress ?? 0;
        const progressPercentage = Math.min(100, Math.max(0, Number(rawVal)));
        runAction(
            () => api.put(`/tasks/${task.id}/progress`, { progressPercentage }),
            `Updated progress on "${task.title}" to ${progressPercentage}%.`
        );
    };

    const handleSubmitTask = (taskId) => {
        runAction(() => api.post(`/tasks/${taskId}/submit`), `Task #${taskId} submitted for review.`);
    };

    const handleReviewTask = (taskId, approved) => {
        const feedback =
            (reviewInputs[taskId] || "").trim() ||
            (approved ? "Approved and verified" : "Rework requested");
        runAction(async () => {
            await api.post(`/tasks/${taskId}/review`, { approved, feedback });
            setReviewInputs((prev) => ({ ...prev, [taskId]: "" }));
        }, approved ? "Task approved." : "Task returned for rework.");
    };

    const loadTaskActivity = async (taskId) => {
        if (expandedTaskId === taskId) {
            setExpandedTaskId(null);
            return;
        }
        setExpandedTaskId(taskId);
        const [comRes, attRes] = await Promise.all([
            api.get(`/tasks/${taskId}/comments`).catch(() => null),
            api.get(`/tasks/${taskId}/attachments`).catch(() => null),
        ]);
        setCommentsByTask((prev) => ({
            ...prev,
            [taskId]: Array.isArray(comRes?.data) ? comRes.data : [],
        }));
        setAttachmentsByTask((prev) => ({
            ...prev,
            [taskId]: Array.isArray(attRes?.data) ? attRes.data : [],
        }));
    };

    const handleAddComment = (taskId) => {
        const comment = (commentInputs[taskId] || "").trim();
        if (!comment) return;
        runAction(async () => {
            await api.post(`/tasks/${taskId}/comments`, { comment });
            setCommentInputs((prev) => ({ ...prev, [taskId]: "" }));
            const comRes = await api.get(`/tasks/${taskId}/comments`).catch(() => null);
            setCommentsByTask((prev) => ({
                ...prev,
                [taskId]: Array.isArray(comRes?.data) ? comRes.data : [],
            }));
        }, "Comment posted.");
    };

    const handleFileUpload = async (taskId, file) => {
        if (!file) return;
        setUploadingTaskId(taskId);
        setError("");
        setSuccess("");
        try {
            const formData = new FormData();
            formData.append("file", file);
            await api.post(`/tasks/${taskId}/attachments`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            setSuccess(`Attached "${file.name}" to task #${taskId}.`);
            const attRes = await api.get(`/tasks/${taskId}/attachments`).catch(() => null);
            setAttachmentsByTask((prev) => ({
                ...prev,
                [taskId]: Array.isArray(attRes?.data) ? attRes.data : [],
            }));
            setExpandedTaskId(taskId);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to upload attachment");
        } finally {
            setUploadingTaskId(null);
        }
    };

    const handleDownloadAttachment = async (taskId, att) => {
        try {
            const res = await api.get(`/tasks/${taskId}/attachments/${att.id}/download`, {
                responseType: "blob",
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", att.originalFilename || `attachment-${att.id}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to download attachment");
        }
    };

    const handleDeleteAttachment = (taskId, attachmentId) => {
        runAction(async () => {
            await api.delete(`/tasks/${taskId}/attachments/${attachmentId}`);
            const attRes = await api.get(`/tasks/${taskId}/attachments`).catch(() => null);
            setAttachmentsByTask((prev) => ({
                ...prev,
                [taskId]: Array.isArray(attRes?.data) ? attRes.data : [],
            }));
        }, "Attachment deleted.");
    };

    // --- Project, Member, Milestone & Task Mapping Handlers ---
    const handleCreateProject = (e) => {
        e.preventDefault();
        runAction(async () => {
            await api.post("/projects", {
                projectName: projectForm.projectName,
                description: projectForm.description || null,
                projectManagerId: projectForm.projectManagerId
                    ? Number(projectForm.projectManagerId)
                    : null,
                startDate: projectForm.startDate,
                deadline: projectForm.deadline,
            });
            setProjectForm(INITIAL_PROJECT_FORM);
            setShowProjectForm(false);
        }, `Project "${projectForm.projectName}" created.`);
    };

    const handleAddProjectMember = (e) => {
        e.preventDefault();
        if (!selectedProjectId) return;
        runAction(
            () =>
                api.post(`/projects/${selectedProjectId}/members`, {
                    userId: Number(memberForm.userId),
                    role: memberForm.role,
                }),
            "Member assigned to project."
        );
    };

    const handleAddMilestone = (e) => {
        e.preventDefault();
        if (!selectedProjectId) return;
        runAction(async () => {
            await api.post(`/projects/${selectedProjectId}/milestones`, {
                milestoneName: milestoneForm.milestoneName,
                description: milestoneForm.description || null,
                targetDate: milestoneForm.targetDate,
            });
            setMilestoneForm({ milestoneName: "", description: "", targetDate: "" });
        }, `Milestone "${milestoneForm.milestoneName}" created.`);
    };

    const handleUpdateMilestoneStatus = (milestoneId, status) => {
        if (!selectedProjectId) return;
        runAction(
            () =>
                api.put(`/projects/${selectedProjectId}/milestones/${milestoneId}`, {
                    status,
                }),
            `Milestone #${milestoneId} marked ${status}.`
        );
    };

    const handleMapTaskToProject = (e) => {
        e.preventDefault();
        if (!selectedProjectId || !mapTaskId) return;
        runAction(
            () => api.post(`/projects/${selectedProjectId}/tasks/${mapTaskId}`),
            `Task #${mapTaskId} mapped to Project #${selectedProjectId}.`
        );
    };

    // --- Export Reports ---
    const handleExport = async (reportType, format) => {
        setError("");
        try {
            const res = await api.get(`/reports/export/${reportType}?format=${format}`, {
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
                "Export failed. Verify your subscription plan includes report exports."
            );
        }
    };

    const displayedTasks =
        taskScope === "company" && canManageProjects
            ? companyTasks.length > 0
                ? companyTasks
                : taskReports
            : myTasks;

    const totalProjectsCount = projects.length || projectReports.length;
    const totalCompanyTasksCount = companyTasks.length || taskReports.length;
    const completedCount = (companyTasks.length > 0 ? companyTasks : myTasks).filter(
        (t) => ["COMPLETED", "APPROVED"].includes((t.status || t.taskStatus || "").toUpperCase())
    ).length;

    return (
        <div style={{ display: "grid", gap: 20, color: "#0f172a", textAlign: "left" }}>
            {/* Top Header & Pill Tabs */}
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
                        Tasks & Projects
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
                        Tenant #{user?.companyId} • Track project execution, milestones, task progress, and reviews
                    </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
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
                            onClick={() => setActiveTab("tasks")}
                            style={activeTab === "tasks" ? activePillTab : inactivePillTab}
                        >
                            Tasks Board
                        </button>
                        <button
                            onClick={() => setActiveTab("projects")}
                            style={activeTab === "projects" ? activePillTab : inactivePillTab}
                        >
                            Projects & Milestones
                        </button>
                    </div>

                    {canManageProjects && activeTab === "tasks" && (
                        <button onClick={() => setShowTaskForm((prev) => !prev)} style={primaryBtnStyle}>
                            {showTaskForm ? "Close Form" : "+ New Task"}
                        </button>
                    )}
                    {canManageProjects && activeTab === "projects" && (
                        <button onClick={() => setShowProjectForm((prev) => !prev)} style={primaryBtnStyle}>
                            {showProjectForm ? "Close Form" : "+ New Project"}
                        </button>
                    )}
                </div>
            </div>

            {/* 4 KPI Stat Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16 }}>
                <StatCard icon="📁" iconBg="#eff6ff" iconColor="#2563eb" label="Total Projects" value={totalProjectsCount} />
                <StatCard icon="📋" iconBg="#f5f3ff" iconColor="#7c3aed" label="My Tasks" value={myTasks.length} />
                <StatCard icon="🏢" iconBg="#fef3c7" iconColor="#b45309" label="Company Tasks" value={totalCompanyTasksCount} />
                <StatCard icon="✔" iconBg="#dcfce7" iconColor="#15803d" label="Completed" value={completedCount} />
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

            {/* ==================== TAB 1: TASKS BOARD ==================== */}
            {activeTab === "tasks" && (
                <>
                    {showTaskForm && canManageProjects && (
                        <div style={cardStyle}>
                            <div style={sectionHeaderStyle}>
                                <span>ASSIGN NEW TASK</span>
                            </div>
                            <form
                                onSubmit={handleCreateTask}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                                    gap: 14,
                                }}
                            >
                                <div>
                                    <label style={labelStyle}>Task Title *</label>
                                    <input
                                        required
                                        maxLength={200}
                                        value={taskForm.title}
                                        onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                                        placeholder="e.g. Build GST Invoice PDF"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div>
                                    <label style={labelStyle}>Assign To (User ID) *</label>
                                    {employees.length > 0 ? (
                                        <select
                                            required
                                            value={taskForm.assignedTo}
                                            onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                                            style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                        >
                                            {employees.map((emp) => {
                                                const targetId = emp.userId ?? emp.id;
                                                return (
                                                    <option key={emp.id} value={targetId}>
                                                        {emp.employeeCode} — {emp.firstName} {emp.lastName || ""}{" "}
                                                        {emp.userId ? `(User #${emp.userId})` : ""}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                    ) : (
                                        <input
                                            type="number"
                                            required
                                            value={taskForm.assignedTo}
                                            onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                                            placeholder="User ID *"
                                            style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                        />
                                    )}
                                </div>

                                <div>
                                    <label style={labelStyle}>Priority *</label>
                                    <select
                                        required
                                        value={taskForm.priority}
                                        onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    >
                                        <option value="LOW">LOW</option>
                                        <option value="MEDIUM">MEDIUM</option>
                                        <option value="HIGH">HIGH</option>
                                        <option value="URGENT">URGENT</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={labelStyle}>Start Date</label>
                                    <input
                                        type="date"
                                        value={taskForm.startDate}
                                        onChange={(e) => setTaskForm({ ...taskForm, startDate: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div>
                                    <label style={labelStyle}>Due Date</label>
                                    <input
                                        type="date"
                                        min={new Date().toISOString().slice(0, 10)}
                                        value={taskForm.dueDate}
                                        onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div style={{ gridColumn: "1 / -1" }}>
                                    <label style={labelStyle}>Description</label>
                                    <textarea
                                        rows={2}
                                        value={taskForm.description}
                                        onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                                        placeholder="Task details and deliverables..."
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                                    <button type="button" onClick={() => setShowTaskForm(false)} style={secondaryBtnStyle}>
                                        Cancel
                                    </button>
                                    <button type="submit" style={primaryBtnStyle}>
                                        Create Task
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Task List & Export Controls */}
                    <div style={cardStyle}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: 12,
                                marginBottom: 16,
                                paddingBottom: 14,
                                borderBottom: "1px solid #f1f5f9",
                            }}
                        >
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                <button
                                    onClick={() => setTaskScope("my")}
                                    style={taskScope === "my" ? activePillTab : secondaryBtnStyle}
                                >
                                    My Tasks ({myTasks.length})
                                </button>
                                {canManageProjects && (
                                    <button
                                        onClick={() => setTaskScope("company")}
                                        style={taskScope === "company" ? activePillTab : secondaryBtnStyle}
                                    >
                                        Company Tasks ({totalCompanyTasksCount})
                                    </button>
                                )}
                            </div>

                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                <button onClick={() => handleExport("tasks", "pdf")} style={secondaryBtnStyle}>
                                    Export PDF
                                </button>
                                <button onClick={() => handleExport("tasks", "excel")} style={secondaryBtnStyle}>
                                    Export Excel
                                </button>
                            </div>
                        </div>

                        {loading ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>Loading tasks...</p>
                        ) : displayedTasks.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>No tasks found in this view.</p>
                        ) : (
                            <div style={{ display: "grid", gap: 14 }}>
                                {displayedTasks.map((task) => {
                                    const id = task.id ?? task.taskId;
                                    const title = task.title ?? task.taskTitle;
                                    const status = task.status ?? task.taskStatus ?? "PENDING";
                                    const currentPct =
                                        progressEdits[id] ?? task.progressPercentage ?? task.progress ?? 0;
                                    const isExpanded = expandedTaskId === id;
                                    const taskComments = commentsByTask[id] || [];
                                    const taskAttachments = attachmentsByTask[id] || [];

                                    return (
                                        <div
                                            key={id}
                                            style={{
                                                border: "1px solid #e5e7eb",
                                                borderRadius: 10,
                                                padding: 16,
                                                background: "#ffffff",
                                                display: "grid",
                                                gap: 12,
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "flex-start",
                                                    flexWrap: "wrap",
                                                    gap: 8,
                                                }}
                                            >
                                                <div>
                                                    <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
                                                        #{id} — {title}
                                                    </div>
                                                    {task.description && (
                                                        <div style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>
                                                            {task.description}
                                                        </div>
                                                    )}
                                                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                                                        {task.employeeName ? `Assignee: ${task.employeeName} • ` : ""}
                                                        {task.dueDate ? `Due: ${task.dueDate}` : ""}
                                                    </div>
                                                </div>

                                                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                                    <span style={badgeStyle("#eff6ff", "#452d5c")}>
                                                        {task.priority || "MEDIUM"}
                                                    </span>
                                                    <span
                                                        style={badgeStyle(
                                                            status === "COMPLETED" || status === "APPROVED"
                                                                ? "#dcfce7"
                                                                : "#f1f5f9",
                                                            status === "COMPLETED" || status === "APPROVED"
                                                                ? "#15803d"
                                                                : "#334155"
                                                        )}
                                                    >
                                                        {status}
                                                    </span>
                                                </div>
                                            </div>

                                            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                                                <div
                                                    style={{
                                                        flex: 1,
                                                        minWidth: 140,
                                                        height: 8,
                                                        background: "#e5e7eb",
                                                        borderRadius: 999,
                                                        overflow: "hidden",
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            width: `${Math.min(100, Math.max(0, Number(currentPct)))}%`,
                                                            height: "100%",
                                                            background: "#452d5c",
                                                            borderRadius: 999,
                                                        }}
                                                    />
                                                </div>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    max={100}
                                                    value={currentPct}
                                                    onChange={(e) =>
                                                        setProgressEdits((prev) => ({
                                                            ...prev,
                                                            [id]: e.target.value,
                                                        }))
                                                    }
                                                    style={{ ...inputStyle, width: 68, padding: "5px 8px" }}
                                                />
                                                <span style={{ fontSize: 12, color: "#475569" }}>%</span>
                                                <button
                                                    onClick={() => handleUpdateProgress({ ...task, id, title })}
                                                    style={{ ...secondaryBtnStyle, padding: "5px 10px", fontSize: 12 }}
                                                >
                                                    Save Progress
                                                </button>

                                                {status !== "SUBMITTED" && status !== "COMPLETED" && status !== "APPROVED" && (
                                                    <button
                                                        onClick={() => handleSubmitTask(id)}
                                                        style={{ ...primaryBtnStyle, padding: "5px 10px", fontSize: 12 }}
                                                    >
                                                        Submit for Review
                                                    </button>
                                                )}

                                                <label
                                                    style={{
                                                        ...secondaryBtnStyle,
                                                        padding: "5px 10px",
                                                        fontSize: 12,
                                                        display: "inline-block",
                                                    }}
                                                >
                                                    {uploadingTaskId === id ? "Uploading..." : "+ Attach File"}
                                                    <input
                                                        type="file"
                                                        style={{ display: "none" }}
                                                        onChange={(e) => handleFileUpload(id, e.target.files?.[0])}
                                                    />
                                                </label>

                                                <button
                                                    onClick={() => loadTaskActivity(id)}
                                                    style={{ ...secondaryBtnStyle, padding: "5px 10px", fontSize: 12 }}
                                                >
                                                    {isExpanded ? "Hide Details" : "Comments & Files"}
                                                </button>
                                            </div>

                                            {isExpanded && (
                                                <div
                                                    style={{
                                                        background: "#f8fafc",
                                                        border: "1px solid #e5e7eb",
                                                        borderRadius: 8,
                                                        padding: 12,
                                                        display: "grid",
                                                        gap: 10,
                                                        fontSize: 12.5,
                                                    }}
                                                >
                                                    <div>
                                                        <strong>Attachments ({taskAttachments.length}):</strong>
                                                        {taskAttachments.length === 0 ? (
                                                            <span style={{ color: "#64748b", marginLeft: 6 }}>None</span>
                                                        ) : (
                                                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
                                                                {taskAttachments.map((att) => (
                                                                    <span
                                                                        key={att.id}
                                                                        style={{
                                                                            display: "inline-flex",
                                                                            alignItems: "center",
                                                                            gap: 6,
                                                                            padding: "4px 8px",
                                                                            borderRadius: 6,
                                                                            background: "#ffffff",
                                                                            border: "1px solid #e5e7eb",
                                                                        }}
                                                                    >
                                                                        <span>{att.originalFilename || `File #${att.id}`}</span>
                                                                        <button
                                                                            onClick={() => handleDownloadAttachment(id, att)}
                                                                            style={{
                                                                                border: "none",
                                                                                background: "none",
                                                                                color: "#452d5c",
                                                                                cursor: "pointer",
                                                                                fontWeight: 600,
                                                                                padding: 0,
                                                                            }}
                                                                        >
                                                                            Download
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleDeleteAttachment(id, att.id)}
                                                                            style={{
                                                                                border: "none",
                                                                                background: "none",
                                                                                color: "#dc2626",
                                                                                cursor: "pointer",
                                                                                fontWeight: 600,
                                                                                padding: 0,
                                                                            }}
                                                                        >
                                                                            ×
                                                                        </button>
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div>
                                                        <strong>Comments ({taskComments.length}):</strong>
                                                        {taskComments.length === 0 ? (
                                                            <span style={{ color: "#64748b", marginLeft: 6 }}>No comments yet.</span>
                                                        ) : (
                                                            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                                                                {taskComments.map((c, idx) => (
                                                                    <li key={c.id || idx} style={{ marginBottom: 4 }}>
                                                                        {c.comment}
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            <div
                                                style={{
                                                    display: "flex",
                                                    flexWrap: "wrap",
                                                    gap: 8,
                                                    paddingTop: 10,
                                                    borderTop: "1px solid #f1f5f9",
                                                }}
                                            >
                                                <input
                                                    type="text"
                                                    value={commentInputs[id] || ""}
                                                    onChange={(e) =>
                                                        setCommentInputs((prev) => ({ ...prev, [id]: e.target.value }))
                                                    }
                                                    placeholder="Add task comment..."
                                                    style={{ ...inputStyle, flex: 1, minWidth: 180, padding: "6px 10px" }}
                                                />
                                                <button
                                                    onClick={() => handleAddComment(id)}
                                                    style={{ ...secondaryBtnStyle, padding: "6px 12px", fontSize: 12 }}
                                                >
                                                    Comment
                                                </button>

                                                {canManageProjects && (
                                                    <>
                                                        <input
                                                            type="text"
                                                            value={reviewInputs[id] || ""}
                                                            onChange={(e) =>
                                                                setReviewInputs((prev) => ({ ...prev, [id]: e.target.value }))
                                                            }
                                                            placeholder="Review feedback..."
                                                            style={{ ...inputStyle, minWidth: 170, padding: "6px 10px" }}
                                                        />
                                                        <button
                                                            onClick={() => handleReviewTask(id, true)}
                                                            style={{
                                                                ...primaryBtnStyle,
                                                                background: "#16a34a",
                                                                padding: "6px 12px",
                                                                fontSize: 12,
                                                            }}
                                                        >
                                                            Approve
                                                        </button>
                                                        <button
                                                            onClick={() => handleReviewTask(id, false)}
                                                            style={{
                                                                ...primaryBtnStyle,
                                                                background: "#dc2626",
                                                                padding: "6px 12px",
                                                                fontSize: 12,
                                                            }}
                                                        >
                                                            Request Rework
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* ==================== TAB 2: PROJECTS & MILESTONES ==================== */}
            {activeTab === "projects" && (
                <>
                    {showProjectForm && canManageProjects && (
                        <div style={cardStyle}>
                            <div style={sectionHeaderStyle}>
                                <span>CREATE NEW PROJECT</span>
                            </div>
                            <form
                                onSubmit={handleCreateProject}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                                    gap: 14,
                                }}
                            >
                                <div>
                                    <label style={labelStyle}>Project Name *</label>
                                    <input
                                        required
                                        maxLength={200}
                                        value={projectForm.projectName}
                                        onChange={(e) =>
                                            setProjectForm({ ...projectForm, projectName: e.target.value })
                                        }
                                        placeholder="e.g. Durozen Workpulse v2"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div>
                                    <label style={labelStyle}>Project Manager</label>
                                    {employees.length > 0 ? (
                                        <select
                                            value={projectForm.projectManagerId}
                                            onChange={(e) =>
                                                setProjectForm({ ...projectForm, projectManagerId: e.target.value })
                                            }
                                            style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                        >
                                            {employees.map((emp) => {
                                                const targetId = emp.userId ?? emp.id;
                                                return (
                                                    <option key={emp.id} value={targetId}>
                                                        {emp.employeeCode} — {emp.firstName} {emp.lastName || ""}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                    ) : (
                                        <input
                                            type="number"
                                            value={projectForm.projectManagerId}
                                            onChange={(e) =>
                                                setProjectForm({ ...projectForm, projectManagerId: e.target.value })
                                            }
                                            placeholder="Manager User ID"
                                            style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                        />
                                    )}
                                </div>

                                <div>
                                    <label style={labelStyle}>Start Date *</label>
                                    <input
                                        type="date"
                                        required
                                        value={projectForm.startDate}
                                        onChange={(e) =>
                                            setProjectForm({ ...projectForm, startDate: e.target.value })
                                        }
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div>
                                    <label style={labelStyle}>Deadline *</label>
                                    <input
                                        type="date"
                                        required
                                        value={projectForm.deadline}
                                        onChange={(e) =>
                                            setProjectForm({ ...projectForm, deadline: e.target.value })
                                        }
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div style={{ gridColumn: "1 / -1" }}>
                                    <label style={labelStyle}>Description</label>
                                    <input
                                        value={projectForm.description}
                                        onChange={(e) =>
                                            setProjectForm({ ...projectForm, description: e.target.value })
                                        }
                                        placeholder="Project scope and objectives"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>

                                <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                                    <button type="button" onClick={() => setShowProjectForm(false)} style={secondaryBtnStyle}>
                                        Cancel
                                    </button>
                                    <button type="submit" style={primaryBtnStyle}>
                                        Create Project
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Active Projects Table */}
                    <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: 10,
                                padding: "16px 20px",
                                borderBottom: "1px solid #e5e7eb",
                            }}
                        >
                            <span style={{ fontSize: 15, fontWeight: 700 }}>Company Projects</span>
                            <div style={{ display: "flex", gap: 8 }}>
                                <button onClick={() => handleExport("projects", "pdf")} style={secondaryBtnStyle}>
                                    Export PDF
                                </button>
                                <button onClick={() => handleExport("projects", "excel")} style={secondaryBtnStyle}>
                                    Export Excel
                                </button>
                            </div>
                        </div>

                        {projects.length === 0 && projectReports.length === 0 ? (
                            <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>
                                No projects created yet.
                            </p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                                        <th style={thStyle}>ID</th>
                                        <th style={thStyle}>Project Name</th>
                                        <th style={thStyle}>Timeline</th>
                                        <th style={thStyle}>Status</th>
                                        <th style={{ ...thStyle, textAlign: "right" }}>Select</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {(projects.length > 0 ? projects : projectReports).map((p, idx) => {
                                        const pid = String(p.id ?? p.projectId);
                                        const isSelected = selectedProjectId === pid;
                                        return (
                                            <tr
                                                key={pid || idx}
                                                style={{
                                                    borderBottom: "1px solid #f1f5f9",
                                                    background: isSelected ? "#eff6ff" : "transparent",
                                                }}
                                            >
                                                <td style={tdStyle}>#{pid}</td>
                                                <td style={{ ...tdStyle, fontWeight: 600 }}>
                                                    {p.projectName || `Project #${pid}`}
                                                </td>
                                                <td style={tdStyle}>
                                                    {p.startDate || "—"} → {p.deadline || "—"}
                                                </td>
                                                <td style={tdStyle}>
                                                        <span style={badgeStyle("#eff6ff", "#452d5c")}>
                                                            {p.completionPercentage != null
                                                                ? `${Math.round(p.completionPercentage)}%`
                                                                : p.status || "ACTIVE"}
                                                        </span>
                                                </td>
                                                <td style={{ ...tdStyle, textAlign: "right" }}>
                                                    <button
                                                        onClick={() => handleSelectProject(pid)}
                                                        style={isSelected ? primaryBtnStyle : secondaryBtnStyle}
                                                    >
                                                        {isSelected ? "Selected" : "Manage"}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Selected Project: Members, Milestones & Task Mapping */}
                    {selectedProjectId && (
                        <div style={cardStyle}>
                            <div style={sectionHeaderStyle}>
                                <span>PROJECT #{selectedProjectId} — TEAM MEMBERS & MILESTONES</span>
                            </div>

                            <div style={{ marginBottom: 18 }}>
                                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                                    Milestones ({projectMilestones.length})
                                </div>
                                {projectMilestones.length === 0 ? (
                                    <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>
                                        No milestones added to this project yet.
                                    </p>
                                ) : (
                                    <div style={{ display: "grid", gap: 8 }}>
                                        {projectMilestones.map((m) => (
                                            <div
                                                key={m.id}
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    flexWrap: "wrap",
                                                    gap: 10,
                                                    padding: "10px 14px",
                                                    background: "#f8fafc",
                                                    border: "1px solid #e5e7eb",
                                                    borderRadius: 8,
                                                    fontSize: 13,
                                                }}
                                            >
                                                <div>
                                                    <strong>#{m.id} — {m.milestoneName}</strong> • Target: {m.targetDate} •{" "}
                                                    <span style={{ fontWeight: 600 }}>{m.status}</span>
                                                </div>
                                                {canManageProjects && (
                                                    <div style={{ display: "flex", gap: 6 }}>
                                                        {["PENDING", "IN_PROGRESS", "COMPLETED"].map((st) => (
                                                            <button
                                                                key={st}
                                                                onClick={() => handleUpdateMilestoneStatus(m.id, st)}
                                                                style={{
                                                                    ...(m.status === st ? primaryBtnStyle : secondaryBtnStyle),
                                                                    padding: "4px 8px",
                                                                    fontSize: 11,
                                                                }}
                                                            >
                                                                {st}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div style={{ marginBottom: 18 }}>
                                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                                    Assigned Members ({projectMembers.length})
                                </div>
                                {projectMembers.length === 0 ? (
                                    <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>
                                        No members assigned yet.
                                    </p>
                                ) : (
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                        {projectMembers.map((pm) => (
                                            <span key={pm.id} style={badgeStyle("#f1f5f9", "#0f172a")}>
                                                User #{pm.userId} ({pm.role})
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {canManageProjects && (
                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                                        gap: 14,
                                        paddingTop: 14,
                                        borderTop: "1px solid #e5e7eb",
                                    }}
                                >
                                    <form onSubmit={handleAddProjectMember} style={{ display: "grid", gap: 8 }}>
                                        <div style={{ fontSize: 13, fontWeight: 700 }}>Assign Team Member</div>
                                        {employees.length > 0 ? (
                                            <select
                                                value={memberForm.userId}
                                                onChange={(e) => setMemberForm({ ...memberForm, userId: e.target.value })}
                                                style={inputStyle}
                                            >
                                                {employees.map((emp) => {
                                                    const uid = emp.userId ?? emp.id;
                                                    return (
                                                        <option key={emp.id} value={uid}>
                                                            {emp.employeeCode} — {emp.firstName} {emp.lastName || ""}
                                                        </option>
                                                    );
                                                })}
                                            </select>
                                        ) : (
                                            <input
                                                type="number"
                                                required
                                                value={memberForm.userId}
                                                onChange={(e) => setMemberForm({ ...memberForm, userId: e.target.value })}
                                                placeholder="User ID *"
                                                style={inputStyle}
                                            />
                                        )}
                                        <select
                                            value={memberForm.role}
                                            onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}
                                            style={inputStyle}
                                        >
                                            <option value="MEMBER">MEMBER</option>
                                            <option value="LEAD">LEAD</option>
                                            <option value="MANAGER">MANAGER</option>
                                        </select>
                                        <button type="submit" style={primaryBtnStyle}>
                                            Assign Member
                                        </button>
                                    </form>

                                    <form onSubmit={handleAddMilestone} style={{ display: "grid", gap: 8 }}>
                                        <div style={{ fontSize: 13, fontWeight: 700 }}>Add Milestone</div>
                                        <input
                                            required
                                            value={milestoneForm.milestoneName}
                                            onChange={(e) =>
                                                setMilestoneForm({ ...milestoneForm, milestoneName: e.target.value })
                                            }
                                            placeholder="Milestone Name *"
                                            style={inputStyle}
                                        />
                                        <input
                                            type="date"
                                            required
                                            value={milestoneForm.targetDate}
                                            onChange={(e) =>
                                                setMilestoneForm({ ...milestoneForm, targetDate: e.target.value })
                                            }
                                            style={inputStyle}
                                        />
                                        <input
                                            value={milestoneForm.description}
                                            onChange={(e) =>
                                                setMilestoneForm({ ...milestoneForm, description: e.target.value })
                                            }
                                            placeholder="Description"
                                            style={inputStyle}
                                        />
                                        <button type="submit" style={primaryBtnStyle}>
                                            Create Milestone
                                        </button>
                                    </form>

                                    <form onSubmit={handleMapTaskToProject} style={{ display: "grid", gap: 8 }}>
                                        <div style={{ fontSize: 13, fontWeight: 700 }}>Map Existing Task to Project</div>
                                        {companyTasks.length > 0 ? (
                                            <select
                                                value={mapTaskId}
                                                onChange={(e) => setMapTaskId(e.target.value)}
                                                style={inputStyle}
                                            >
                                                {companyTasks.map((t) => (
                                                    <option key={t.id} value={t.id}>
                                                        #{t.id} — {t.title}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            <input
                                                type="number"
                                                required
                                                value={mapTaskId}
                                                onChange={(e) => setMapTaskId(e.target.value)}
                                                placeholder="Task ID *"
                                                style={inputStyle}
                                            />
                                        )}
                                        <button type="submit" style={primaryBtnStyle}>
                                            Map Task to Project
                                        </button>
                                    </form>
                                </div>
                            )}
                        </div>
                    )}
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

function badgeStyle(bg, color) {
    return {
        padding: "3px 9px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 700,
        background: bg,
        color,
    };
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
    marginBottom: 14,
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