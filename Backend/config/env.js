const DEFAULT_DEV_ORIGINS = ["http://localhost:5173"];

const normalizeOrigin = (value) =>
  String(value || "")
    .trim()
    .replace(/\/+$/, "");

const getAllowedOrigins = () => {
  const configured = [];

  if (process.env.CORS_ORIGINS) {
    for (const entry of process.env.CORS_ORIGINS.split(",")) {
      const normalized = normalizeOrigin(entry);
      if (normalized) configured.push(normalized);
    }
  }

  if (process.env.FRONTEND_URL) {
    const normalizedFrontend = normalizeOrigin(process.env.FRONTEND_URL);
    if (normalizedFrontend) configured.push(normalizedFrontend);
  }

  const uniqueOrigins = [...new Set(configured)];
  if (uniqueOrigins.length > 0) {
    return uniqueOrigins;
  }

  return process.env.NODE_ENV === "production" ? [] : [...DEFAULT_DEV_ORIGINS];
};

const getCorsOptions = () => ({
  origin: (requestOrigin, callback) => {
    if (!requestOrigin) {
      return callback(null, true);
    }
    const normalized = normalizeOrigin(requestOrigin);
    const allowedOrigins = getAllowedOrigins();
    return callback(null, allowedOrigins.includes(normalized));
  },
  credentials: true,
});

const getPort = () => {
  const parsed = Number(process.env.PORT);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 5001;
};

const getBodyLimit = () => (process.env.BODY_LIMIT || "").trim() || "50mb";

const getJwtSecret = () => {
  const secret = (process.env.JWT_SECRET || "").trim();
  if (secret) return secret;

  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable is required in production");
  }

  return "Psingh@12345";
};

const getJwtExpiresIn = () =>
  (process.env.JWT_EXPIRES_IN || "").trim() || "7d";

const getJitsiBaseUrl = () =>
  normalizeOrigin(process.env.JITSI_BASE_URL || "https://meet.jit.si");

const getPrimaryFrontendUrl = () => {
  const frontendUrl = normalizeOrigin(process.env.FRONTEND_URL);
  if (frontendUrl) return frontendUrl;
  return getAllowedOrigins()[0] || DEFAULT_DEV_ORIGINS[0];
};

const shouldEnableDebugRoutes = () =>
  process.env.NODE_ENV !== "production" ||
  process.env.ENABLE_DEBUG_ROUTES === "true";

const validateProductionEnv = () => {
  if (process.env.NODE_ENV !== "production") return;

  if (!(process.env.MONGO_URI || "").trim()) {
    throw new Error("MONGO_URI environment variable is required in production");
  }

  getJwtSecret();

  if (getAllowedOrigins().length === 0) {
    console.warn(
      "Warning: CORS_ORIGINS / FRONTEND_URL not set in production; cross-origin browser requests will be denied."
    );
  }
};

module.exports = {
  normalizeOrigin,
  getAllowedOrigins,
  getCorsOptions,
  getPort,
  getBodyLimit,
  getJwtSecret,
  getJwtExpiresIn,
  getJitsiBaseUrl,
  getPrimaryFrontendUrl,
  shouldEnableDebugRoutes,
  validateProductionEnv,
};
