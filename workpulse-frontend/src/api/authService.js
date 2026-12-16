import api from "./axiosClient";

let latestCsrfToken = null;

export async function initCsrf() {
    const res = await api.get("/auth/csrf");
    latestCsrfToken = res.data?.token || null;
    return latestCsrfToken;
}

export async function login(email, password) {
    // Fetch fresh CSRF token directly from JSON response
    const csrfToken = await initCsrf();

    const params = new URLSearchParams();
    params.append("email", email);
    params.append("password", password);

    const loginRes = await api.post("/auth/login", params, {
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            ...(csrfToken ? { "X-XSRF-TOKEN": csrfToken } : {}),
        },
    });

    const meRes = await api.get("/auth/me");
    return { message: loginRes.data.message, user: meRes.data };
}

export async function getCurrentUser() {
    const res = await api.get("/auth/me");
    return res.data;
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
}