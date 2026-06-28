import axios from "axios";

// Production backend (Render). Used as a fallback so a missing/blank
// REACT_APP_BACKEND_URL on Vercel can't break the app the way it did before
// (it built `${undefined}/api` and POSTed to the Vercel origin -> 405).
const DEFAULT_BACKEND_URL = "https://smyjemetocz.onrender.com";

const ENV_BACKEND_URL = (process.env.REACT_APP_BACKEND_URL || "").trim();
// Strip any trailing slash(es) so we never produce a double slash in `${url}/api`.
const BACKEND_URL = (ENV_BACKEND_URL || DEFAULT_BACKEND_URL).replace(/\/+$/, "");
export const API_BASE = `${BACKEND_URL}/api`;

if (!ENV_BACKEND_URL && process.env.NODE_ENV !== "test") {
  // eslint-disable-next-line no-console
  console.warn(`[smyjemeto] REACT_APP_BACKEND_URL not set — using fallback ${BACKEND_URL}`);
}

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("admin_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      // token expired or missing — flush
      localStorage.removeItem("admin_token");
      if (window.location.pathname.startsWith("/admin") && !window.location.pathname.endsWith("/login")) {
        window.location.href = "/admin/login";
      }
    }
    return Promise.reject(err);
  }
);

export default api;

export function formatApiError(detail) {
  if (detail == null) return "Něco se pokazilo, zkuste to znovu.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}
