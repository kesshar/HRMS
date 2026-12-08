import axios from "axios";

const DEFAULT_API_URL = "http://localhost:5000/api";

const normalizeUrl = (url) => String(url || "").trim().replace(/\/+$/, "");

const rawApiUrl = normalizeUrl(import.meta.env.VITE_API_URL || DEFAULT_API_URL);

export const API_BASE_URL = rawApiUrl.endsWith("/api")
  ? rawApiUrl
  : `${rawApiUrl}/api`;

export const BACKEND_URL = API_BASE_URL.replace(/\/api$/, "");

export const SOCKET_URL = normalizeUrl(
  import.meta.env.VITE_SOCKET_URL || BACKEND_URL
);

export const resolveAssetUrl = (assetPath) => {
  if (!assetPath) return null;
  const normalized = String(assetPath).trim().replace(/\\/g, "/");
  if (!normalized) return null;
  if (/^(https?:|data:|blob:)/i.test(normalized)) return normalized;
  const cleanPath = normalized.startsWith("/") ? normalized : `/${normalized}`;
  return `${BACKEND_URL}${cleanPath}`;
};

const API = axios.create({
  baseURL: API_BASE_URL,
});

// Attach token automatically
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("employeeToken");
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

export default API;