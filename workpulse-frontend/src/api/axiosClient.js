import axios from "axios";

function resolveApiBaseUrl() {
    const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;
    if (!rawBaseUrl || !rawBaseUrl.trim()) {
        return "http://localhost:8080/api";
    }

    const cleaned = rawBaseUrl.trim().replace(/\/+$/, "");
    return cleaned.endsWith("/api") ? cleaned : `${cleaned}/api`;
}

const api = axios.create({
    baseURL: resolveApiBaseUrl(),
    withCredentials: true,
});

let cachedCsrfToken = null;
let csrfPromise = null;

export async function refreshCsrfToken() {
    if (csrfPromise) {
        return csrfPromise;
    }

    csrfPromise = api
        .get("/auth/csrf")
        .then((res) => {
            cachedCsrfToken = res.data?.token || null;
            return cachedCsrfToken;
        })
        .catch(() => {
            cachedCsrfToken = null;
            return null;
        })
        .finally(() => {
            csrfPromise = null;
        });

    return csrfPromise;
}

api.interceptors.request.use(async (config) => {
    const method = config.method?.toUpperCase();
    const isCsrfRequest = config.url?.includes("/auth/csrf");

    if (!isCsrfRequest && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        if (!cachedCsrfToken) {
            await refreshCsrfToken();
        }
        if (cachedCsrfToken) {
            config.headers["X-XSRF-TOKEN"] = cachedCsrfToken;
        }
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const isCsrfRequest = originalRequest?.url?.includes("/auth/csrf");

        if (
            originalRequest &&
            !isCsrfRequest &&
            error.response?.status === 403 &&
            !originalRequest._retry
        ) {
            originalRequest._retry = true;
            cachedCsrfToken = null;
            const freshToken = await refreshCsrfToken();
            if (freshToken) {
                originalRequest.headers["X-XSRF-TOKEN"] = freshToken;
            }
            return api(originalRequest);
        }

        return Promise.reject(error);
    }
);

export default api;