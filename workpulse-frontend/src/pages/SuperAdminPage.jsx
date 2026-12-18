import { useEffect, useState } from "react";
import api from "../api/axiosClient";

const INITIAL_PLAN_FORM = {
    planName: "",
    planCode: "",
    description: "",
    monthlyPrice: "999.00",
    annualPrice: "9990.00",
    currency: "INR",
    employeeLimit: 25,
    trialDays: 14,
};

const INITIAL_COMPANY_FORM = {
    companyName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    website: "",
    adminFirstName: "",
    adminLastName: "",
    adminEmail: "",
    adminPassword: "",
    selectedPlanId: "",
    billingCycle: "MONTHLY",
};

export default function SuperAdminPage() {
    const [tab, setTab] = useState("tenants");

    // Platform Stats & Companies
    const [stats, setStats] = useState(null);
    const [companies, setCompanies] = useState([]);
    const [companySearch, setCompanySearch] = useState("");

    // Subscription Override Drawer/Panel
    const [overrideTarget, setOverrideTarget] = useState(null);
    const [overrideForm, setOverrideForm] = useState({
        planId: "",
        status: "ACTIVE",
        billingCycle: "MONTHLY",
        durationDays: 30,
    });

    // Register New Tenant Stacked Page View
    const [showRegisterForm, setShowRegisterForm] = useState(false);
    const [companyForm, setCompanyForm] = useState(INITIAL_COMPANY_FORM);
    const [registering, setRegistering] = useState(false);

    // Plans CRUD State
    const [plans, setPlans] = useState([]);
    const [showPlanForm, setShowPlanForm] = useState(false);
    const [editingPlanId, setEditingPlanId] = useState(null);
    const [planForm, setPlanForm] = useState(INITIAL_PLAN_FORM);

    // Trial Management State
    const [trialForm, setTrialForm] = useState({
        companyId: "",
        planId: "",
        billingCycle: "MONTHLY",
    });
    const [lookupCompanyId, setLookupCompanyId] = useState("");
    const [trialDetails, setTrialDetails] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadPlatform = async () => {
        setLoading(true);
        setError("");
        try {
            const [statsRes, compRes, plansRes] = await Promise.all([
                api.get("/super-admin/stats").catch(() => null),
                api.get("/super-admin/companies").catch(() => null),
                api.get("/super-admin/plans").catch(() => null),
            ]);

            setStats(statsRes?.data || null);

            const compList = Array.isArray(compRes?.data) ? compRes.data : [];
            setCompanies(compList);
            if (compList.length > 0) {
                const firstCompId = String(compList[0].companyId);
                setTrialForm((prev) => ({ ...prev, companyId: prev.companyId || firstCompId }));
                setLookupCompanyId((prev) => prev || firstCompId);
            }

            const planList = Array.isArray(plansRes?.data) ? plansRes.data : [];
            setPlans(planList);
            if (planList.length > 0) {
                const firstPlanId = String(planList[0].id);
                setTrialForm((prev) => ({ ...prev, planId: prev.planId || firstPlanId }));
                setOverrideForm((prev) => ({ ...prev, planId: prev.planId || firstPlanId }));
                setCompanyForm((prev) => ({ ...prev, selectedPlanId: prev.selectedPlanId || firstPlanId }));
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPlatform();
    }, []);

    const runAction = async (fn, msg) => {
        setError("");
        setSuccess("");
        try {
            const res = await fn();
            if (msg) setSuccess(msg);
            await loadPlatform();
            return res;
        } catch (err) {
            setError(err.response?.data?.message || "Operation failed");
            return null;
        }
    };

    // --- Tenant Registration (CompanyController: POST /api/companies/register) ---
    const handleRegisterCompany = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setRegistering(true);
        try {
            const payload = {
                companyName: companyForm.companyName.trim(),
                email: companyForm.email.trim(),
                phone: companyForm.phone.trim() || null,
                address: companyForm.address.trim() || null,
                city: companyForm.city.trim() || null,
                state: companyForm.state.trim() || null,
                country: companyForm.country.trim() || "India",
                website: companyForm.website.trim() || null,
                adminEmail: companyForm.adminEmail.trim(),
                adminPassword: companyForm.adminPassword,
            };

            await api.post("/companies/register", payload);
            setSuccess(`Company "${payload.companyName}" created with admin ${payload.adminEmail}.`);
            setCompanyForm({
                ...INITIAL_COMPANY_FORM,
                selectedPlanId: plans[0] ? String(plans[0].id) : "",
            });
            setShowRegisterForm(false);
            await loadPlatform();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to create company.");
        } finally {
            setRegistering(false);
        }
    };

    // --- Subscription Override (SuperAdminController: PATCH /api/super-admin/companies/{companyId}/subscription) ---
    const openOverridePanel = (company) => {
        setOverrideTarget(company);
        const matchingPlan = plans.find((p) => p.planCode === company.planCode) || plans[0];
        setOverrideForm({
            planId: matchingPlan ? String(matchingPlan.id) : "",
            status: company.subscriptionStatus || "ACTIVE",
            billingCycle: company.billingCycle || "MONTHLY",
            durationDays: 30,
        });
        setError("");
        setSuccess("");
    };

    const handleOverrideSubmit = (e) => {
        e.preventDefault();
        if (!overrideTarget) return;
        runAction(async () => {
            await api.patch(`/super-admin/companies/${overrideTarget.companyId}/subscription`, {
                planId: Number(overrideForm.planId),
                status: overrideForm.status,
                billingCycle: overrideForm.billingCycle,
                durationDays: Number(overrideForm.durationDays),
            });
            setOverrideTarget(null);
        }, `Updated subscription for ${overrideTarget.companyName} (#${overrideTarget.companyId}).`);
    };

    // --- Plans CRUD (SuperAdminController: /api/super-admin/plans) ---
    const openCreatePlan = () => {
        setEditingPlanId(null);
        setPlanForm(INITIAL_PLAN_FORM);
        setShowPlanForm((prev) => !prev);
        setError("");
        setSuccess("");
    };

    const openEditPlan = (plan) => {
        setEditingPlanId(plan.id);
        setPlanForm({
            planName: plan.planName || "",
            planCode: plan.planCode || "",
            description: plan.description || "",
            monthlyPrice: String(plan.monthlyPrice ?? "0.00"),
            annualPrice: plan.annualPrice != null ? String(plan.annualPrice) : "",
            currency: plan.currency || "INR",
            employeeLimit: plan.employeeLimit ?? 10,
            trialDays: plan.trialDays ?? 0,
        });
        setShowPlanForm(true);
        setError("");
        setSuccess("");
    };

    const handleSavePlan = (e) => {
        e.preventDefault();
        const payload = {
            planName: planForm.planName.trim(),
            planCode: planForm.planCode.trim().toUpperCase(),
            description: planForm.description.trim() || null,
            monthlyPrice: Number(planForm.monthlyPrice),
            annualPrice: planForm.annualPrice !== "" ? Number(planForm.annualPrice) : null,
            currency: planForm.currency.trim().toUpperCase(),
            employeeLimit: Number(planForm.employeeLimit),
            trialDays: Number(planForm.trialDays),
        };

        runAction(
            async () => {
                if (editingPlanId) {
                    await api.put(`/super-admin/plans/${editingPlanId}`, payload);
                } else {
                    await api.post("/super-admin/plans", payload);
                }
                setPlanForm(INITIAL_PLAN_FORM);
                setEditingPlanId(null);
                setShowPlanForm(false);
            },
            editingPlanId ? `Plan "${payload.planName}" updated.` : `Plan "${payload.planName}" created.`
        );
    };

    const handleTogglePlanStatus = (plan) => {
        const nextActive = !plan.active;
        runAction(
            () => api.patch(`/super-admin/plans/${plan.id}/status?active=${nextActive}`),
            `Plan "${plan.planName}" ${nextActive ? "activated" : "deactivated"}.`
        );
    };

    // --- Trials (TrialController: /api/subscriptions/trials) ---
    const handleStartTrial = (e) => {
        e.preventDefault();
        runAction(async () => {
            const res = await api.post("/subscriptions/trials", {
                companyId: Number(trialForm.companyId),
                planId: Number(trialForm.planId),
                billingCycle: trialForm.billingCycle,
            });
            setTrialDetails(res.data);
        }, `Free trial started for Company #${trialForm.companyId}.`);
    };

    const handleCheckTrial = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        try {
            const res = await api.get(`/subscriptions/trials/company/${lookupCompanyId}`);
            setTrialDetails(res.data);
        } catch (err) {
            setTrialDetails(null);
            setError(err.response?.data?.message || "No trial record found for this company.");
        }
    };

    const handleExpireTrials = () => {
        runAction(async () => {
            const res = await api.post("/subscriptions/trials/expire");
            setSuccess(typeof res.data === "string" ? res.data : "Expired trials processed.");
        });
    };

    const filteredCompanies = companies.filter((c) => {
        const q = companySearch.trim().toLowerCase();
        if (!q) return true;
        return [
            String(c.companyId),
            c.companyName,
            c.email,
            c.city,
            c.state,
            c.planName,
            c.planCode,
            c.subscriptionStatus,
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q);
    });

    /* ==================== DEDICATED "CREATE NEW COMPANY" STACKED VIEW ==================== */
    if (showRegisterForm && tab === "tenants") {
        return (
            <div style={{ maxWidth: 820, margin: "0 auto", display: "grid", gap: 18, textAlign: "left" }}>
                {/* Back Link & Title */}
                <div>
                    <button
                        type="button"
                        onClick={() => {
                            setShowRegisterForm(false);
                            setError("");
                        }}
                        style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            color: "#452d5c",
                            fontSize: 13.5,
                            fontWeight: 600,
                            cursor: "pointer",
                            marginBottom: 10,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                        }}
                    >
                        ‹ Back to Companies
                    </button>
                    <h1 style={{ margin: "0 0 6px", fontSize: 28, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.02em" }}>
                        Create New Company
                    </h1>
                    <p style={{ margin: 0, fontSize: 14, color: "#64748b" }}>
                        Set up a new company profile, administrator credentials, and subscription plan.
                    </p>
                </div>

                {error && (
                    <div style={{ ...alertStyle, background: "#fef2f2", color: "#b91c1c", borderColor: "#fecaca" }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleRegisterCompany} style={{ display: "grid", gap: 18 }}>
                    {/* CARD 1: COMPANY */}
                    <section style={stackedCardStyle}>
                        <div style={sectionHeaderStyle}>
                            <span style={{ fontSize: 15 }}>🏢</span>
                            <span>COMPANY</span>
                        </div>

                        <div style={{ display: "grid", gap: 14 }}>
                            <div>
                                <label style={labelStyle}>Company Name *</label>
                                <input
                                    required
                                    maxLength={150}
                                    value={companyForm.companyName}
                                    onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                                    placeholder="Enter your company name"
                                    style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
                                <div>
                                    <label style={labelStyle}>Company Email *</label>
                                    <input
                                        type="email"
                                        required
                                        value={companyForm.email}
                                        onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                                        placeholder="contact@company.com"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Country *</label>
                                    <select
                                        required
                                        value={companyForm.country}
                                        onChange={(e) => setCompanyForm({ ...companyForm, country: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    >
                                        <option value="India">India</option>
                                        <option value="United States">United States</option>
                                        <option value="United Kingdom">United Kingdom</option>
                                        <option value="Singapore">Singapore</option>
                                        <option value="UAE">UAE</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 14 }}>
                                <div>
                                    <label style={labelStyle}>Phone</label>
                                    <input
                                        value={companyForm.phone}
                                        onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                                        placeholder="+91 9876543210"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>City</label>
                                    <input
                                        value={companyForm.city}
                                        onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
                                        placeholder="Chennai"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>State</label>
                                    <input
                                        value={companyForm.state}
                                        onChange={(e) => setCompanyForm({ ...companyForm, state: e.target.value })}
                                        placeholder="Tamil Nadu"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* CARD 2: ADMINISTRATOR */}
                    <section style={stackedCardStyle}>
                        <div style={sectionHeaderStyle}>
                            <span style={{ fontSize: 15, color: "#452d5c" }}>👥</span>
                            <span>ADMINISTRATOR</span>
                        </div>

                        <div style={{ display: "grid", gap: 14 }}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
                                <div>
                                    <label style={labelStyle}>First Name</label>
                                    <input
                                        value={companyForm.adminFirstName}
                                        onChange={(e) => setCompanyForm({ ...companyForm, adminFirstName: e.target.value })}
                                        placeholder="Enter admin first name"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Last Name</label>
                                    <input
                                        value={companyForm.adminLastName}
                                        onChange={(e) => setCompanyForm({ ...companyForm, adminLastName: e.target.value })}
                                        placeholder="Enter admin last name"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
                                <div>
                                    <label style={labelStyle}>Email Address *</label>
                                    <input
                                        type="email"
                                        required
                                        value={companyForm.adminEmail}
                                        onChange={(e) => setCompanyForm({ ...companyForm, adminEmail: e.target.value })}
                                        placeholder="Enter admin email address"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Initial Password (8–72 chars) *</label>
                                    <input
                                        type="password"
                                        minLength={8}
                                        maxLength={72}
                                        required
                                        value={companyForm.adminPassword}
                                        onChange={(e) => setCompanyForm({ ...companyForm, adminPassword: e.target.value })}
                                        placeholder="Set a secure password"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* CARD 3: SUBSCRIPTION */}
                    <section style={stackedCardStyle}>
                        <div style={sectionHeaderStyle}>
                            <span style={{ fontSize: 15, color: "#452d5c" }}>💳</span>
                            <span>SUBSCRIPTION</span>
                        </div>

                        <div style={{ display: "grid", gap: 14 }}>
                            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 12, alignItems: "end" }}>
                                <div>
                                    <label style={labelStyle}>Plan Tier</label>
                                    <select
                                        value={companyForm.selectedPlanId}
                                        onChange={(e) => setCompanyForm({ ...companyForm, selectedPlanId: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    >
                                        {plans.length === 0 ? (
                                            <option value="">Default Plan</option>
                                        ) : (
                                            plans.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.planName} ({p.currency} {p.monthlyPrice}/mo)
                                                </option>
                                            ))
                                        )}
                                    </select>
                                </div>

                                <div style={{ display: "flex", gap: 8 }}>
                                    {["MONTHLY", "YEARLY"].map((cycle) => {
                                        const active = companyForm.billingCycle === cycle;
                                        return (
                                            <button
                                                key={cycle}
                                                type="button"
                                                onClick={() => setCompanyForm({ ...companyForm, billingCycle: cycle })}
                                                style={{
                                                    padding: "9px 14px",
                                                    borderRadius: 8,
                                                    border: active ? "1.5px solid #2563eb" : "1px solid #d1d5db",
                                                    background: active ? "#eff6ff" : "#ffffff",
                                                    color: active ? "#581185" : "#334155",
                                                    fontSize: 13,
                                                    fontWeight: 600,
                                                    cursor: "pointer",
                                                }}
                                            >
                                                {cycle === "MONTHLY" ? "Monthly Plan" : "Annual Plan"}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Footer Action Row */}
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 4 }}>
                        <button
                            type="button"
                            onClick={() => {
                                setShowRegisterForm(false);
                                setError("");
                            }}
                            style={secondaryBtnStyle}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={registering}
                            style={{ ...primaryBtnStyle, padding: "10px 22px", fontSize: 13.5 }}
                        >
                            {registering ? "Creating..." : "Create Company →"}
                        </button>
                    </div>
                </form>
            </div>
        );
    }

    /* ==================== STANDARD SUPER ADMIN CONSOLE ==================== */
    return (
        <div style={{ display: "grid", gap: 20, color: "#0f172a", textAlign: "left" }}>
            {/* Top Console Header */}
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
                    <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800, color: "#301947" }}>
                        Super Admin Platform Console
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
                        Multi-tenant organization governance, SaaS pricing plans, and trial lifecycle
                    </p>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <button
                        onClick={() => setTab("tenants")}
                        style={tab === "tenants" ? primaryBtnStyle : secondaryBtnStyle}
                    >
                        Tenants ({companies.length})
                    </button>
                    <button
                        onClick={() => setTab("plans")}
                        style={tab === "plans" ? primaryBtnStyle : secondaryBtnStyle}
                    >
                        SaaS Plans ({plans.length})
                    </button>
                    <button
                        onClick={() => setTab("trials")}
                        style={tab === "trials" ? primaryBtnStyle : secondaryBtnStyle}
                    >
                        Trials Control
                    </button>
                </div>
            </div>

            {/* Platform SaaS KPI Cards */}
            {stats && (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                        gap: 16,
                    }}
                >
                    <KpiCard
                        label="Total Companies"
                        value={stats.totalCompanies}
                        subtext={`${stats.totalUsers} platform users`}
                        accent="#2563eb"
                    />
                    <KpiCard
                        label="Active Employees"
                        value={stats.totalActiveEmployees}
                        subtext="Across all tenants"
                        accent="#0284c7"
                    />
                    <KpiCard
                        label="Active / Trial Subs"
                        value={`${stats.activeSubscriptions} / ${stats.trialSubscriptions}`}
                        subtext={`${stats.expiredOrCancelledSubscriptions} expired/cancelled`}
                        accent="#16a34a"
                    />
                    <KpiCard
                        label="Gross Revenue"
                        value={`${stats.currency || "INR"} ${stats.totalGrossRevenue ?? 0}`}
                        subtext={`${stats.paidInvoicesCount} paid invoice${stats.paidInvoicesCount === 1 ? "" : "s"}`}
                        accent="#7c3aed"
                    />
                </div>
            )}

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

            {/* ==================== TAB 1: REGISTERED TENANTS ==================== */}
            {tab === "tenants" && (
                <>
                    {/* Subscription Override Panel */}
                    {overrideTarget && (
                        <div style={{ ...cardStyle, borderColor: "#93c5fd", background: "#eff6ff" }}>
                            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>
                                Override Subscription — {overrideTarget.companyName} (Company #{overrideTarget.companyId})
                            </h3>
                            <form
                                onSubmit={handleOverrideSubmit}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                                    gap: 12,
                                    alignItems: "end",
                                }}
                            >
                                <div>
                                    <label style={labelStyle}>Target Plan *</label>
                                    <select
                                        required
                                        value={overrideForm.planId}
                                        onChange={(e) => setOverrideForm({ ...overrideForm, planId: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box", background: "#fff" }}
                                    >
                                        {plans.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                #{p.id} — {p.planName} ({p.planCode})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label style={labelStyle}>Subscription Status *</label>
                                    <select
                                        required
                                        value={overrideForm.status}
                                        onChange={(e) => setOverrideForm({ ...overrideForm, status: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box", background: "#fff" }}
                                    >
                                        <option value="TRIAL">TRIAL</option>
                                        <option value="ACTIVE">ACTIVE</option>
                                        <option value="PAST_DUE">PAST_DUE</option>
                                        <option value="EXPIRED">EXPIRED</option>
                                        <option value="CANCELLED">CANCELLED</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={labelStyle}>Billing Cycle *</label>
                                    <select
                                        required
                                        value={overrideForm.billingCycle}
                                        onChange={(e) => setOverrideForm({ ...overrideForm, billingCycle: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box", background: "#fff" }}
                                    >
                                        <option value="MONTHLY">MONTHLY</option>
                                        <option value="YEARLY">YEARLY</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={labelStyle}>Duration (Days) *</label>
                                    <input
                                        type="number"
                                        min={1}
                                        required
                                        value={overrideForm.durationDays}
                                        onChange={(e) => setOverrideForm({ ...overrideForm, durationDays: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box", background: "#fff" }}
                                    />
                                </div>

                                <div style={{ display: "flex", gap: 8 }}>
                                    <button type="submit" style={primaryBtnStyle}>
                                        Apply Override
                                    </button>
                                    <button type="button" onClick={() => setOverrideTarget(null)} style={secondaryBtnStyle}>
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Tenant Companies Table */}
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
                            <input
                                type="text"
                                value={companySearch}
                                onChange={(e) => setCompanySearch(e.target.value)}
                                placeholder="Search company name, email, city, plan, or status..."
                                style={{ ...inputStyle, flex: 1, minWidth: 230 }}
                            />
                            <button onClick={() => setShowRegisterForm(true)} style={primaryBtnStyle}>
                                + Create New Company
                            </button>
                        </div>

                        {loading ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>Loading tenant organizations...</p>
                        ) : filteredCompanies.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>No tenant companies found.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
                                        <th style={thStyle}>ID</th>
                                        <th style={thStyle}>Company</th>
                                        <th style={thStyle}>Location</th>
                                        <th style={thStyle}>Employees</th>
                                        <th style={thStyle}>Plan</th>
                                        <th style={thStyle}>Sub Status</th>
                                        <th style={thStyle}>Ends</th>
                                        <th style={thStyle}>Action</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {filteredCompanies.map((c) => (
                                        <tr key={c.companyId} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={{ ...tdStyle, fontWeight: 600 }}>#{c.companyId}</td>
                                            <td style={tdStyle}>
                                                <div style={{ fontWeight: 600 }}>{c.companyName}</div>
                                                <div style={{ fontSize: 12, color: "#64748b" }}>{c.email}</div>
                                            </td>
                                            <td style={tdStyle}>
                                                {[c.city, c.state, c.country].filter(Boolean).join(", ") || "—"}
                                            </td>
                                            <td style={tdStyle}>{c.activeEmployees}</td>
                                            <td style={tdStyle}>
                                                {c.planName ? `${c.planName} (${c.billingCycle || ""})` : "None"}
                                            </td>
                                            <td style={tdStyle}>
                                                    <span
                                                        style={{
                                                            padding: "3px 9px",
                                                            borderRadius: 999,
                                                            fontSize: 11,
                                                            fontWeight: 700,
                                                            background:
                                                                c.subscriptionStatus === "ACTIVE"
                                                                    ? "#dcfce7"
                                                                    : c.subscriptionStatus === "TRIAL"
                                                                        ? "#dbeafe"
                                                                        : "#f1f5f9",
                                                            color:
                                                                c.subscriptionStatus === "ACTIVE"
                                                                    ? "#15803d"
                                                                    : c.subscriptionStatus === "TRIAL"
                                                                        ? "#1d4ed8"
                                                                        : "#475569",
                                                        }}
                                                    >
                                                        {c.subscriptionStatus || "NONE"}
                                                    </span>
                                            </td>
                                            <td style={tdStyle}>
                                                {c.subscriptionEndDate
                                                    ? new Date(c.subscriptionEndDate).toLocaleDateString()
                                                    : "—"}
                                            </td>
                                            <td style={tdStyle}>
                                                <button
                                                    onClick={() => openOverridePanel(c)}
                                                    style={{ ...secondaryBtnStyle, fontSize: 12, padding: "5px 10px" }}
                                                >
                                                    Override Sub
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* ==================== TAB 2: SAAS PLANS ==================== */}
            {tab === "plans" && (
                <>
                    {showPlanForm && (
                        <div style={cardStyle}>
                            <h3 style={{ margin: "0 0 14px", fontSize: 16 }}>
                                {editingPlanId ? `Edit Plan #${editingPlanId}` : "Create SaaS Subscription Plan"}
                            </h3>
                            <form
                                onSubmit={handleSavePlan}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                                    gap: 12,
                                }}
                            >
                                <div>
                                    <label style={labelStyle}>Plan Name *</label>
                                    <input
                                        required
                                        maxLength={100}
                                        value={planForm.planName}
                                        onChange={(e) => setPlanForm({ ...planForm, planName: e.target.value })}
                                        placeholder="e.g. Enterprise"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Plan Code (A-Z, 0-9, _, -) *</label>
                                    <input
                                        required
                                        maxLength={50}
                                        pattern="^[A-Za-z0-9_-]+$"
                                        value={planForm.planCode}
                                        onChange={(e) =>
                                            setPlanForm({ ...planForm, planCode: e.target.value.toUpperCase() })
                                        }
                                        placeholder="e.g. ENTERPRISE_INR"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Monthly Price *</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        required
                                        value={planForm.monthlyPrice}
                                        onChange={(e) => setPlanForm({ ...planForm, monthlyPrice: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Annual Price</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={planForm.annualPrice}
                                        onChange={(e) => setPlanForm({ ...planForm, annualPrice: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Currency (3-letter) *</label>
                                    <input
                                        required
                                        minLength={3}
                                        maxLength={3}
                                        value={planForm.currency}
                                        onChange={(e) =>
                                            setPlanForm({ ...planForm, currency: e.target.value.toUpperCase() })
                                        }
                                        placeholder="INR"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Employee Limit *</label>
                                    <input
                                        type="number"
                                        min={1}
                                        required
                                        value={planForm.employeeLimit}
                                        onChange={(e) => setPlanForm({ ...planForm, employeeLimit: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Trial Days *</label>
                                    <input
                                        type="number"
                                        min={0}
                                        required
                                        value={planForm.trialDays}
                                        onChange={(e) => setPlanForm({ ...planForm, trialDays: e.target.value })}
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div style={{ gridColumn: "1 / -1" }}>
                                    <label style={labelStyle}>Description</label>
                                    <input
                                        maxLength={500}
                                        value={planForm.description}
                                        onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                                        placeholder="Included features and seat limits"
                                        style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowPlanForm(false);
                                            setEditingPlanId(null);
                                        }}
                                        style={secondaryBtnStyle}
                                    >
                                        Cancel
                                    </button>
                                    <button type="submit" style={primaryBtnStyle}>
                                        {editingPlanId ? "Update Plan" : "Create Plan"}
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
                            <h3 style={{ margin: 0, fontSize: 16 }}>Configured Subscription Plans</h3>
                            <button onClick={openCreatePlan} style={primaryBtnStyle}>
                                {showPlanForm && !editingPlanId ? "Close Form" : "+ Create Plan"}
                            </button>
                        </div>

                        {plans.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: 13 }}>No subscription plans configured yet.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                    <thead>
                                    <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
                                        <th style={thStyle}>ID</th>
                                        <th style={thStyle}>Plan Name</th>
                                        <th style={thStyle}>Code</th>
                                        <th style={thStyle}>Monthly / Annual</th>
                                        <th style={thStyle}>Employee Limit</th>
                                        <th style={thStyle}>Trial</th>
                                        <th style={thStyle}>Status</th>
                                        <th style={thStyle}>Actions</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {plans.map((p) => (
                                        <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={tdStyle}>#{p.id}</td>
                                            <td style={{ ...tdStyle, fontWeight: 600 }}>{p.planName}</td>
                                            <td style={{ ...tdStyle, fontFamily: "monospace" }}>{p.planCode}</td>
                                            <td style={tdStyle}>
                                                {p.currency} {p.monthlyPrice} / {p.annualPrice ?? "—"}
                                            </td>
                                            <td style={tdStyle}>{p.employeeLimit}</td>
                                            <td style={tdStyle}>{p.trialDays}d</td>
                                            <td style={tdStyle}>
                                                    <span
                                                        style={{
                                                            padding: "3px 9px",
                                                            borderRadius: 999,
                                                            fontSize: 11,
                                                            fontWeight: 700,
                                                            background: p.active ? "#dcfce7" : "#f1f5f9",
                                                            color: p.active ? "#15803d" : "#475569",
                                                        }}
                                                    >
                                                        {p.active ? "ACTIVE" : "INACTIVE"}
                                                    </span>
                                            </td>
                                            <td style={{ ...tdStyle, display: "flex", gap: 6 }}>
                                                <button
                                                    onClick={() => openEditPlan(p)}
                                                    style={{ ...secondaryBtnStyle, fontSize: 12, padding: "4px 9px" }}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleTogglePlanStatus(p)}
                                                    style={{ ...secondaryBtnStyle, fontSize: 12, padding: "4px 9px" }}
                                                >
                                                    {p.active ? "Deactivate" : "Activate"}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* ==================== TAB 3: TRIALS CONTROL ==================== */}
            {tab === "trials" && (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                        gap: 16,
                    }}
                >
                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Start Company Free Trial</h3>
                        <form onSubmit={handleStartTrial} style={{ display: "grid", gap: 10 }}>
                            {companies.length > 0 ? (
                                <select
                                    required
                                    value={trialForm.companyId}
                                    onChange={(e) => setTrialForm({ ...trialForm, companyId: e.target.value })}
                                    style={inputStyle}
                                >
                                    {companies.map((c) => (
                                        <option key={c.companyId} value={c.companyId}>
                                            #{c.companyId} — {c.companyName}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <input
                                    type="number"
                                    min={1}
                                    required
                                    value={trialForm.companyId}
                                    onChange={(e) => setTrialForm({ ...trialForm, companyId: e.target.value })}
                                    placeholder="Company ID *"
                                    style={inputStyle}
                                />
                            )}

                            <select
                                required
                                value={trialForm.planId}
                                onChange={(e) => setTrialForm({ ...trialForm, planId: e.target.value })}
                                style={inputStyle}
                            >
                                {plans.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        #{p.id} — {p.planName} ({p.trialDays}d trial)
                                    </option>
                                ))}
                            </select>

                            <select
                                value={trialForm.billingCycle}
                                onChange={(e) => setTrialForm({ ...trialForm, billingCycle: e.target.value })}
                                style={inputStyle}
                            >
                                <option value="MONTHLY">MONTHLY</option>
                                <option value="YEARLY">YEARLY</option>
                            </select>

                            <button type="submit" style={primaryBtnStyle}>
                                Start Trial
                            </button>
                        </form>
                    </div>

                    <div style={cardStyle}>
                        <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Inspect or Expire Trials</h3>
                        <form onSubmit={handleCheckTrial} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                            <input
                                type="number"
                                min={1}
                                required
                                value={lookupCompanyId}
                                onChange={(e) => setLookupCompanyId(e.target.value)}
                                placeholder="Company ID"
                                style={{ ...inputStyle, flex: 1 }}
                            />
                            <button type="submit" style={secondaryBtnStyle}>
                                Check Trial
                            </button>
                        </form>

                        {trialDetails && (
                            <div
                                style={{
                                    background: "#f8fafc",
                                    padding: 12,
                                    borderRadius: 8,
                                    border: "1px solid #e5e7eb",
                                    fontSize: 12.5,
                                    marginBottom: 12,
                                    display: "grid",
                                    gap: 4,
                                }}
                            >
                                <div>
                                    <strong>Company #{trialDetails.companyId}:</strong> {trialDetails.planName} (
                                    {trialDetails.status})
                                </div>
                                <div>
                                    <strong>Remaining Days:</strong> {trialDetails.remainingDays ?? "—"}
                                </div>
                                {trialDetails.trialEndDate && (
                                    <div>
                                        <strong>Trial Ends:</strong>{" "}
                                        {new Date(trialDetails.trialEndDate).toLocaleString()}
                                    </div>
                                )}
                            </div>
                        )}

                        <button
                            onClick={handleExpireTrials}
                            style={{ ...primaryBtnStyle, background: "#0a1628", width: "100%" }}
                        >
                            Process Expired Trials Now
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

function KpiCard({ label, value, subtext, accent }) {
    return (
        <div
            style={{
                ...cardStyle,
                borderTop: `3px solid ${accent}`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
            }}
        >
            <div style={{ fontSize: 11.5, color: "#64748b", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.04em" }}>
                {label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, margin: "8px 0 4px", color: "#0f172a" }}>
                {value}
            </div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{subtext}</div>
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

const stackedCardStyle = {
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: "22px 24px",
    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
    textAlign: "left",
};

const sectionHeaderStyle = {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.06em",
    color: "#334155",
    marginBottom: 16,
    paddingBottom: 10,
    borderBottom: "1px solid #f1f5f9",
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
    fontSize: 12.5,
    fontWeight: 600,
    color: "#334155",
    marginBottom: 5,
};

const primaryBtnStyle = {
    padding: "9px 16px",
    background: "#a360d5",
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