// api.ts
import axios from "axios";
import { DEMO_READ_ONLY_MESSAGE, isDemoReadOnlySession } from "../utils/demoMode";

export const OK = 200;
export const CREATED = 201;
export const NO_CONTENT = 204;
export const UNAUTHORIZED = 401;

export interface ISuccessfulDelete {
  successful: true;
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  // Sends/receives the HttpOnly JWT cookie on every request instead of an
  // Authorization header. Requires the backend CORS config to set
  // `credentials: true` and to not use a wildcard origin.
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  }
});

const readOnlyBlockedMethods = new Set(["post", "put", "patch", "delete"]);
const readOnlyAllowedMutationPaths = new Set(["auth/login", "auth/logout", "auth/refresh"]);

function getRequestPath(url: string | undefined) {
  return (url || "")
    .split("?")[0]
    .replace(/^.*\/api\/v1\//, "")
    .replace(/^\/+/, "");
}

api.interceptors.request.use((config) => {
  const method = (config.method || "get").toLowerCase();
  const path = getRequestPath(config.url);

  if (isDemoReadOnlySession() && readOnlyBlockedMethods.has(method) && !readOnlyAllowedMutationPaths.has(path)) {
    window.dispatchEvent(new CustomEvent("demo-read-only-blocked"));
    return Promise.reject(new axios.CanceledError(DEMO_READ_ONLY_MESSAGE));
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === UNAUTHORIZED) {
      window.dispatchEvent(new CustomEvent("unauthorized"));
    }
    if (error.response?.status === 403 && error.response.data?.error === "forbidden" &&
        typeof error.response.data.permission === "string") {
      window.dispatchEvent(new CustomEvent("permission-forbidden", { detail: { permission: error.response.data.permission } }));
    }
    return Promise.reject(error);
  }
);

export default api;