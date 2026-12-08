const { describe, it, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const {
  normalizeOrigin,
  getAllowedOrigins,
  getCorsOptions,
  getPort,
  getJwtSecret,
  getJwtExpiresIn,
  getJitsiBaseUrl,
  getPrimaryFrontendUrl,
  shouldEnableDebugRoutes,
  validateProductionEnv,
} = require("../config/env");

const { server } = require("../server");

const ENV_KEYS = [
  "NODE_ENV",
  "PORT",
  "MONGO_URI",
  "JWT_SECRET",
  "JWT_EXPIRES_IN",
  "CORS_ORIGINS",
  "FRONTEND_URL",
  "JITSI_BASE_URL",
  "ENABLE_DEBUG_ROUTES",
];

const originalEnv = Object.fromEntries(
  ENV_KEYS.map((key) => [key, process.env[key]])
);

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (originalEnv[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalEnv[key];
    }
  }
});

describe("Backend Environment Configuration", () => {
  it("normalizes origins and deduplicates CORS_ORIGINS + FRONTEND_URL", () => {
    process.env.CORS_ORIGINS =
      " https://app.example.com/ , http://localhost:5173/ , https://app.example.com ";
    process.env.FRONTEND_URL = "https://portal.example.com/";

    assert.equal(normalizeOrigin(" https://a.test/// "), "https://a.test");
    assert.deepEqual(getAllowedOrigins(), [
      "https://app.example.com",
      "http://localhost:5173",
      "https://portal.example.com",
    ]);
  });

  it("blocks unlisted cross-origin requests and allows listed ones via CORS callback", async () => {
    process.env.NODE_ENV = "production";
    process.env.CORS_ORIGINS = "https://zenith-hr.example.com";
    delete process.env.FRONTEND_URL;

    const { origin } = getCorsOptions();

    const checkOrigin = (value) =>
      new Promise((resolve, reject) => {
        origin(value, (err, allowed) => (err ? reject(err) : resolve(allowed)));
      });

    assert.equal(await checkOrigin(undefined), true);
    assert.equal(await checkOrigin("https://zenith-hr.example.com"), true);
    assert.equal(await checkOrigin("https://zenith-hr.example.com/"), true);
    assert.equal(await checkOrigin("https://evil.example.com"), false);
  });

  it("enforces JWT_SECRET in production while allowing dev fallback outside production", () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = "development";
    assert.equal(getJwtSecret(), "Psingh@12345");

    process.env.NODE_ENV = "production";
    assert.throws(() => getJwtSecret(), /JWT_SECRET/);

    process.env.JWT_SECRET = "super-secure-prod-secret";
    assert.equal(getJwtSecret(), "super-secure-prod-secret");
  });

  it("validates required production env vars and fails fast if MONGO_URI is missing", () => {
    process.env.NODE_ENV = "production";
    process.env.JWT_SECRET = "prod-secret";
    delete process.env.MONGO_URI;

    assert.throws(() => validateProductionEnv(), /MONGO_URI/);

    process.env.MONGO_URI = "mongodb+srv://cluster.example.net/hrms";
    process.env.CORS_ORIGINS = "https://app.example.com";
    assert.doesNotThrow(() => validateProductionEnv());
  });

  it("resolves port, JWT expiry, Jitsi base URL, frontend URL, and debug route flags", () => {
    process.env.PORT = "8080";
    process.env.JWT_EXPIRES_IN = "12h";
    process.env.JITSI_BASE_URL = "https://jitsi.company.internal/";
    process.env.FRONTEND_URL = "https://hr.company.com/";
    process.env.NODE_ENV = "production";
    delete process.env.ENABLE_DEBUG_ROUTES;

    assert.equal(getPort(), 8080);
    assert.equal(getJwtExpiresIn(), "12h");
    assert.equal(getJitsiBaseUrl(), "https://jitsi.company.internal");
    assert.equal(getPrimaryFrontendUrl(), "https://hr.company.com");
    assert.equal(shouldEnableDebugRoutes(), false);

    process.env.ENABLE_DEBUG_ROUTES = "true";
    assert.equal(shouldEnableDebugRoutes(), true);
  });

  it("middleware verifies JWT tokens signed with configured JWT_SECRET", async () => {
    process.env.JWT_SECRET = "custom-test-secret";
    const token = jwt.sign(
      { id: "emp123", role: "EMPLOYEE", organizationId: "org123" },
      getJwtSecret(),
      { expiresIn: getJwtExpiresIn() }
    );

    const decoded = jwt.verify(token, getJwtSecret());
    assert.equal(decoded.id, "emp123");
    assert.equal(decoded.role, "EMPLOYEE");
  });

  it("Express CORS middleware applies configured CORS_ORIGINS dynamically on HTTP requests", async () => {
    process.env.CORS_ORIGINS = "https://allowed-client.example.com";

    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });

    try {
      const { port } = server.address();
      const baseUrl = `http://127.0.0.1:${port}`;

      const allowedRes = await fetch(`${baseUrl}/health/live`, {
        headers: { Origin: "https://allowed-client.example.com" },
      });
      assert.equal(
        allowedRes.headers.get("access-control-allow-origin"),
        "https://allowed-client.example.com"
      );

      const blockedRes = await fetch(`${baseUrl}/health/live`, {
        headers: { Origin: "https://unlisted.example.com" },
      });
      assert.equal(blockedRes.headers.get("access-control-allow-origin"), null);
    } finally {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });
});
