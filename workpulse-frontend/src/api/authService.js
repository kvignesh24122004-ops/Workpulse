import api, { refreshCsrfToken } from "./axiosClient";

let latestCsrfToken = null;

export async function initCsrf() {
    const token = await refreshCsrfToken();
    latestCsrfToken = token || null;
    return latestCsrfToken;
}

export async function login(email, password) {
    const params = new URLSearchParams();
    params.append("email", email.trim());
    params.append("password", password);

    const loginRes = await api.post("/auth/login", params, {
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
        },
    });

    const user = await getCurrentUser();
    return { message: loginRes.data?.message || "Login successful", user };
}

export async function getCurrentUser() {
    try {
        const res = await api.get("/auth/me");
        return res.data;
    } catch (err) {
        if (err.response?.status === 401 || err.response?.status === 403) {
            return null;
        }
        throw err;
    }
}

export async function logout() {
    const csrfToken = await initCsrf();
    await api.post(
        "/auth/logout",
        {},
        {
            headers: csrfToken ? { "X-XSRF-TOKEN": csrfToken } : {},
        }
    );
    latestCsrfToken = null;
}