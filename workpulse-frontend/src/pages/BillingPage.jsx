import { useEffect, useState } from "react";
import api from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

export default function BillingPage() {
    const { user, hasRole } = useAuth();
    const [subscription, setSubscription] = useState(null);
    const [history, setHistory] = useState([]);
    const [plans, setPlans] = useState([]);
    const [invoices, setInvoices] = useState([]);
    const [billingCycle, setBillingCycle] = useState("MONTHLY");

    // Payment Order & GST Verification State
    const [gateway, setGateway] = useState("RAZORPAY");
    const [gstin, setGstin] = useState("");
    const [activeOrder, setActiveOrder] = useState(null);
    const [verifyForm, setVerifyForm] = useState({
        gatewayOrderId: "",
        gatewayPaymentId: "",
        signature: "",
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const isCompanyAdmin = hasRole("COMPANY_ADMIN");

    const loadBilling = async () => {
        setLoading(true);
        setError("");
        try {
            const [subRes, histRes, plansRes, invRes] = await Promise.all([
                user?.companyId
                    ? api.get(`/subscriptions/company/${user.companyId}`).catch(() => null)
                    : Promise.resolve(null),
                user?.companyId
                    ? api.get(`/subscriptions/company/${user.companyId}/history`).catch(() => null)
                    : Promise.resolve(null),
                api.get("/plans/active").catch(() => null),
                api.get("/billing/invoices").catch(() => null),
            ]);

            setSubscription(subRes?.data || null);
            setHistory(Array.isArray(histRes?.data) ? histRes.data : []);
            setPlans(Array.isArray(plansRes?.data) ? plansRes.data : []);
            setInvoices(Array.isArray(invRes?.data) ? invRes.data : []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadBilling();
    }, [user]);

    // Upgrade or Downgrade using PlanChangeRequest(targetPlanId, billingCycle)
    const handlePlanChange = async (targetPlanId, type) => {
        setError("");
        setSuccess("");
        try {
            await api.post(`/subscriptions/${type}`, {
                targetPlanId: Number(targetPlanId),
                billingCycle,
            });
            setSuccess(`Subscription ${type} completed successfully.`);
            await loadBilling();
        } catch (err) {
            setError(err.response?.data?.message || `Failed to ${type} subscription plan`);
        }
    };

    // Create Payment Order using PaymentOrderRequest(planId, billingCycle, paymentGateway, gstin)
    const handleCreateOrder = async (planId) => {
        setError("");
        setSuccess("");
        try {
            const res = await api.post("/billing/create-order", {
                planId: Number(planId),
                billingCycle,
                paymentGateway: gateway || null,
                gstin: gstin.trim() || null,
            });
            const order = res.data;
            setActiveOrder(order);
            setVerifyForm({
                gatewayOrderId: order.gatewayOrderId || "",
                gatewayPaymentId: "",
                signature: "",
            });
            setSuccess(
                `Payment order created (${order.gatewayOrderId}) • Total: ${order.currency} ${order.totalAmount} (incl. GST ${order.gstAmount}).`
            );
        } catch (err) {
            setError(err.response?.data?.message || "Failed to create payment order");
        }
    };

    // Create Renewal Payment Order (POST /api/billing/renew?gateway=...)
    const handleRenewOrder = async () => {
        setError("");
        setSuccess("");
        try {
            const query = gateway ? `?gateway=${encodeURIComponent(gateway)}` : "";
            const res = await api.post(`/billing/renew${query}`);
            const order = res.data;
            setActiveOrder(order);
            setVerifyForm({
                gatewayOrderId: order.gatewayOrderId || "",
                gatewayPaymentId: "",
                signature: "",
            });
            setSuccess(
                `Renewal order created (${order.gatewayOrderId}) • Total: ${order.currency} ${order.totalAmount}.`
            );
        } catch (err) {
            setError(err.response?.data?.message || "Failed to create renewal order");
        }
    };

    // Verify Payment & Generate GST Invoice (POST /api/billing/verify-payment)
    const handleVerifyPayment = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        try {
            const res = await api.post("/billing/verify-payment", {
                gatewayOrderId: verifyForm.gatewayOrderId.trim(),
                gatewayPaymentId: verifyForm.gatewayPaymentId.trim(),
                signature: verifyForm.signature.trim() || null,
                gstin: gstin.trim() || null,
            });
            setSuccess(`Payment verified! GST Invoice ${res.data.invoiceNumber} generated.`);
            setActiveOrder(null);
            setVerifyForm({ gatewayOrderId: "", gatewayPaymentId: "", signature: "" });
            await loadBilling();
        } catch (err) {
            setError(err.response?.data?.message || "Payment verification failed");
        }
    };

    // Cancel Subscription (PATCH /api/subscriptions/{subscriptionId}/cancel)
    const handleCancelSubscription = async () => {
        if (!subscription?.subscriptionId) return;
        setError("");
        setSuccess("");
        try {
            await api.patch(`/subscriptions/${subscription.subscriptionId}/cancel`);
            setSuccess("Subscription cancelled.");
            await loadBilling();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to cancel subscription");
        }
    };

    // Download GST Invoice PDF (GET /api/billing/invoices/{invoiceId}/pdf)
    const handleDownloadPdf = async (invoiceId) => {
        try {
            const res = await api.get(`/billing/invoices/${invoiceId}/pdf`, {
                responseType: "blob",
            });
            const url = window.URL.createObjectURL(
                new Blob([res.data], { type: "application/pdf" })
            );
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `durozen-gst-invoice-${invoiceId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to download GST invoice PDF");
        }
    };

    const currentPrice = subscription
        ? `${subscription.currency} ${
            subscription.billingCycle === "YEARLY"
                ? subscription.annualPrice
                : subscription.monthlyPrice
        }`
        : "—";

    return (
        <div style={{ display: "grid", gap: 20, color: "#0f172a", textAlign: "left" }}>
            {/* Top Header */}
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
                        Billing & Subscription
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
                        Tenant #{user?.companyId} • Manage active SaaS plans, payment orders, and GST tax invoices
                    </p>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <button onClick={handleRenewOrder} style={primaryBtnStyle}>
                        Create Renewal Order
                    </button>
                    {subscription?.status !== "CANCELLED" && subscription?.subscriptionId && (
                        <button
                            onClick={handleCancelSubscription}
                            style={{ ...secondaryBtnStyle, color: "#dc2626", borderColor: "#fecaca" }}
                        >
                            Cancel Subscription
                        </button>
                    )}
                </div>
            </div>

            {/* 4 KPI Summary Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16 }}>
                <StatCard icon="👑" iconBg="#eff6ff" iconColor="#2563eb" label="Current Plan" value={subscription?.planName || "None"} />
                <StatCard icon="💳" iconBg="#dcfce7" iconColor="#15803d" label="Billing Amount" value={currentPrice} />
                <StatCard icon="🧾" iconBg="#f5f3ff" iconColor="#7c3aed" label="GST Invoices" value={invoices.length} />
                <StatCard icon="📦" iconBg="#fef3c7" iconColor="#b45309" label="Available Plans" value={plans.length} />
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

            {/* Active Subscription Details Card */}
            <div style={cardStyle}>
                <div style={sectionHeaderStyle}>
                    <span>ACTIVE SUBSCRIPTION</span>
                </div>
                {loading ? (
                    <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>Loading subscription...</p>
                ) : subscription ? (
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                            gap: 14,
                            fontSize: 13.5,
                        }}
                    >
                        <DetailItem label="Plan" value={`${subscription.planName} (${subscription.billingCycle})`} />
                        <DetailItem
                            label="Status"
                            value={<span style={badgeStyle("#dcfce7", "#15803d")}>{subscription.status}</span>}
                        />
                        <DetailItem label="Price" value={currentPrice} />
                        <DetailItem
                            label="Cycle Ends"
                            value={subscription.endDate ? new Date(subscription.endDate).toLocaleDateString() : "—"}
                        />
                        <DetailItem label="Auto-Renew" value={subscription.autoRenew ? "Enabled" : "Disabled"} />
                    </div>
                ) : (
                    <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>
                        No active subscription found for this company.
                    </p>
                )}
            </div>

            {/* Payment & GST Verification */}
            <div style={cardStyle}>
                <div style={sectionHeaderStyle}>
                    <span>PAYMENT & GST VERIFICATION</span>
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: 14,
                        marginBottom: 16,
                    }}
                >
                    <div>
                        <label style={labelStyle}>Billing Cycle</label>
                        <select
                            value={billingCycle}
                            onChange={(e) => setBillingCycle(e.target.value)}
                            style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                        >
                            <option value="MONTHLY">MONTHLY</option>
                            <option value="YEARLY">YEARLY</option>
                        </select>
                    </div>
                    <div>
                        <label style={labelStyle}>Payment Gateway</label>
                        <select
                            value={gateway}
                            onChange={(e) => setGateway(e.target.value)}
                            style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                        >
                            <option value="RAZORPAY">RAZORPAY</option>
                            <option value="STRIPE">STRIPE</option>
                            <option value="MANUAL">MANUAL</option>
                        </select>
                    </div>
                    <div>
                        <label style={labelStyle}>Company GSTIN (Optional)</label>
                        <input
                            value={gstin}
                            onChange={(e) => setGstin(e.target.value)}
                            placeholder="e.g. 33AABCU9603R1ZM"
                            style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
                        />
                    </div>
                </div>

                {activeOrder && (
                    <div
                        style={{
                            background: "#eff6ff",
                            border: "1px solid #bfdbfe",
                            borderRadius: 8,
                            padding: 14,
                            marginBottom: 14,
                            fontSize: 13,
                            color: "#452d5c",
                        }}
                    >
                        <strong>Pending Order #{activeOrder.paymentId}:</strong> {activeOrder.planName} (
                        {activeOrder.billingCycle}) • Taxable: {activeOrder.currency}{" "}
                        {activeOrder.taxableAmount} + GST: {activeOrder.currency} {activeOrder.gstAmount} ={" "}
                        <strong>
                            {activeOrder.currency} {activeOrder.totalAmount}
                        </strong>
                    </div>
                )}

                <form
                    onSubmit={handleVerifyPayment}
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: 10,
                    }}
                >
                    <input
                        required
                        value={verifyForm.gatewayOrderId}
                        onChange={(e) => setVerifyForm({ ...verifyForm, gatewayOrderId: e.target.value })}
                        placeholder="Gateway Order ID *"
                        style={inputStyle}
                    />
                    <input
                        required
                        value={verifyForm.gatewayPaymentId}
                        onChange={(e) => setVerifyForm({ ...verifyForm, gatewayPaymentId: e.target.value })}
                        placeholder="Gateway Payment ID *"
                        style={inputStyle}
                    />
                    <input
                        value={verifyForm.signature}
                        onChange={(e) => setVerifyForm({ ...verifyForm, signature: e.target.value })}
                        placeholder="Payment Signature (optional)"
                        style={inputStyle}
                    />
                    <button type="submit" style={primaryBtnStyle}>
                        Verify Payment & Issue Invoice
                    </button>
                </form>
            </div>

            {/* Available Subscription Plans */}
            <div style={cardStyle}>
                <div style={sectionHeaderStyle}>
                    <span>AVAILABLE SAAS PLANS</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
                    {plans.map((p) => {
                        const isCurrent = subscription?.planId === p.id;
                        const price = billingCycle === "YEARLY" ? p.annualPrice : p.monthlyPrice;
                        return (
                            <div
                                key={p.id}
                                style={{
                                    border: isCurrent ? "2px solid #2563eb" : "1px solid #e5e7eb",
                                    borderRadius: 10,
                                    padding: 18,
                                    background: isCurrent ? "#f8fafc" : "#ffffff",
                                    display: "flex",
                                    flexDirection: "column",
                                    justifyContent: "space-between",
                                    gap: 14,
                                }}
                            >
                                <div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <span style={{ fontWeight: 700, fontSize: 16, color: "#0f172a" }}>{p.planName}</span>
                                        <span style={{ fontSize: 11, fontFamily: "monospace", color: "#64748b" }}>{p.planCode}</span>
                                    </div>
                                    <p style={{ fontSize: 12.5, color: "#64748b", margin: "6px 0 12px" }}>
                                        {p.description}
                                    </p>
                                    <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a" }}>
                                        {p.currency} {price}
                                        <span style={{ fontSize: 12, fontWeight: 500, color: "#64748b" }}>
                                            {" "}/ {billingCycle.toLowerCase()}
                                        </span>
                                    </div>
                                    <div style={{ fontSize: 12, color: "#475569", marginTop: 6 }}>
                                        Employee Limit: <strong>{p.employeeLimit}</strong>
                                        {p.trialDays > 0 ? ` • ${p.trialDays}-day trial` : ""}
                                    </div>
                                </div>

                                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                                    <button onClick={() => handleCreateOrder(p.id)} style={primaryBtnStyle}>
                                        Create Order
                                    </button>
                                    {isCompanyAdmin && !isCurrent && (
                                        <>
                                            <button onClick={() => handlePlanChange(p.id, "upgrade")} style={secondaryBtnStyle}>
                                                Upgrade
                                            </button>
                                            <button onClick={() => handlePlanChange(p.id, "downgrade")} style={secondaryBtnStyle}>
                                                Downgrade
                                            </button>
                                        </>
                                    )}
                                    {isCurrent && <span style={badgeStyle("#dbeafe", "#a360d5")}>Current Plan</span>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* GST Invoices Table */}
            <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
                <div style={{ padding: "16px 20px", borderBottom: "1px solid #e5e7eb", fontSize: 15, fontWeight: 700 }}>
                    GST Tax Invoices
                </div>
                {invoices.length === 0 ? (
                    <p style={{ padding: 24, margin: 0, color: "#64748b", fontSize: 13 }}>
                        No GST invoices generated yet.
                    </p>
                ) : (
                    <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                            <thead>
                            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                                <th style={thStyle}>Invoice #</th>
                                <th style={thStyle}>Date</th>
                                <th style={thStyle}>GSTIN</th>
                                <th style={thStyle}>Taxable</th>
                                <th style={thStyle}>GST (CGST/SGST/IGST)</th>
                                <th style={thStyle}>Total</th>
                                <th style={thStyle}>Status</th>
                                <th style={{ ...thStyle, textAlign: "right" }}>PDF</th>
                            </tr>
                            </thead>
                            <tbody>
                            {invoices.map((inv) => (
                                <tr key={inv.invoiceId} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                    <td style={{ ...tdStyle, fontWeight: 600 }}>{inv.invoiceNumber}</td>
                                    <td style={tdStyle}>{inv.invoiceDate || "—"}</td>
                                    <td style={tdStyle}>{inv.gstin || "Unregistered"}</td>
                                    <td style={tdStyle}>{inv.currency} {inv.taxableAmount}</td>
                                    <td style={tdStyle}>{inv.currency} {inv.totalTax}</td>
                                    <td style={{ ...tdStyle, fontWeight: 700 }}>{inv.currency} {inv.totalAmount}</td>
                                    <td style={tdStyle}>
                                        <span style={badgeStyle("#dcfce7", "#15803d")}>{inv.status}</span>
                                    </td>
                                    <td style={{ ...tdStyle, textAlign: "right" }}>
                                        <button onClick={() => handleDownloadPdf(inv.invoiceId)} style={secondaryBtnStyle}>
                                            Download PDF
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Subscription History */}
            {history.length > 0 && (
                <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
                    <div style={{ padding: "16px 20px", borderBottom: "1px solid #e5e7eb", fontSize: 15, fontWeight: 700 }}>
                        Subscription History
                    </div>
                    <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                            <thead>
                            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                                <th style={thStyle}>ID</th>
                                <th style={thStyle}>Plan</th>
                                <th style={thStyle}>Cycle</th>
                                <th style={thStyle}>Status</th>
                                <th style={thStyle}>Start Date</th>
                                <th style={thStyle}>End Date</th>
                            </tr>
                            </thead>
                            <tbody>
                            {history.map((h) => (
                                <tr key={h.subscriptionId} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                    <td style={tdStyle}>#{h.subscriptionId}</td>
                                    <td style={{ ...tdStyle, fontWeight: 600 }}>{h.planName}</td>
                                    <td style={tdStyle}>{h.billingCycle}</td>
                                    <td style={tdStyle}>{h.status}</td>
                                    <td style={tdStyle}>{h.startDate ? new Date(h.startDate).toLocaleDateString() : "—"}</td>
                                    <td style={tdStyle}>{h.endDate ? new Date(h.endDate).toLocaleDateString() : "—"}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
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
                <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", lineHeight: 1.2, marginTop: 2 }}>{value}</div>
            </div>
        </div>
    );
}

function DetailItem({ label, value }) {
    return (
        <div>
            <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 600, textTransform: "uppercase", marginBottom: 4 }}>{label}</div>
            <div style={{ fontWeight: 600, color: "#0f172a" }}>{value}</div>
        </div>
    );
}

function badgeStyle(bg, color) {
    return { display: "inline-block", padding: "3px 9px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: bg, color };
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

const inputStyle = { padding: "9px 12px", borderRadius: 8, border: "1px solid #d1d5db", fontSize: 13.5, color: "#0f172a", background: "#ffffff" };
const labelStyle = { display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 5 };
const primaryBtnStyle = { padding: "9px 16px", background: "#a360d5", color: "#ffffff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" };
const secondaryBtnStyle = { padding: "8px 14px", background: "#ffffff", color: "#0f172a", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" };
const alertStyle = { padding: "12px 16px", borderRadius: 10, border: "1px solid", fontSize: 13 };
const thStyle = { padding: "11px 16px", textAlign: "left", fontWeight: 600, fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.04em", color: "#64748b" };
const tdStyle = { padding: "12px 16px", textAlign: "left", color: "#0f172a" };