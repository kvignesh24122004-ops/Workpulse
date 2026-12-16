import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
    withCredentials: true,
});

let cachedCsrfToken = null;

export async function refreshCsrfToken() {
    const res = await api.get("/auth/csrf");
    cachedCsrfToken = res.data?.token || null;
    return cachedCsrfToken;
}

api.interceptors.request.use(async (config) => {
    const method = config.method?.toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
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
        // Retry once with a fresh CSRF token if a 403 occurs
        if (error.response?.status === 403 && !originalRequest._retry) {
            originalRequest._retry = true;
            await refreshCsrfToken();
            if (cachedCsrfToken) {
                originalRequest.headers["X-XSRF-TOKEN"] = cachedCsrfToken;
            }
            return api(originalRequest);
        }
        return Promise.reject(error);
    }
);

export default api;