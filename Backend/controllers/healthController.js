const mongoose = require("mongoose");

const READINESS_TIMEOUT_MS = 2000;

/**
 * Execute a lightweight MongoDB ping with a strict timeout so readiness probes never hang.
 * @param {import("mongodb").Db} db
 * @param {number} timeoutMs
 * @returns {Promise<boolean>}
 */
const pingDatabaseWithTimeout = async (db, timeoutMs) => {
  let timeoutId;

  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error("Database readiness check timed out"));
    }, timeoutMs);
  });

  try {
    const result = await Promise.race([
      db.command({ ping: 1 }, { maxTimeMS: timeoutMs }),
      timeoutPromise,
    ]);
    return Boolean(result && result.ok === 1);
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Execute an admin ping on the existing Mongoose connection with a strict timeout.
 * @param {import("mongodb").Db} db
 * @param {number} timeoutMs
 * @returns {Promise<boolean>}
 */
const pingAdminWithTimeout = async (db, timeoutMs) => {
  let timeoutId;

  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error("Database ping timed out"));
    }, timeoutMs);
  });

  try {
    const pingPromise =
      typeof db.admin === "function"
        ? db.admin().ping()
        : db.command({ ping: 1 }, { maxTimeMS: timeoutMs });

    const result = await Promise.race([pingPromise, timeoutPromise]);
    return Boolean(result && result.ok === 1);
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Liveness probe: confirms the Node.js process and HTTP server are responsive.
 * Does not touch external dependencies or expose internal metadata.
 */
const getLiveness = (req, res) => {
  res.set("Cache-Control", "no-store");
  return res.status(200).json({ status: "alive" });
};

/**
 * Readiness probe: verifies MongoDB connection readiness with a strict timeout.
 */
const getReadiness = async (req, res) => {
  res.set("Cache-Control", "no-store");

  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return res.status(503).json({
      status: "not_ready",
      checks: {
        database: "disconnected",
      },
    });
  }

  try {
    const isHealthy = await pingDatabaseWithTimeout(
      mongoose.connection.db,
      READINESS_TIMEOUT_MS
    );

    if (!isHealthy) {
      return res.status(503).json({
        status: "not_ready",
        checks: {
          database: "disconnected",
        },
      });
    }

    return res.status(200).json({
      status: "ready",
      checks: {
        database: "connected",
      },
    });
  } catch {
    return res.status(503).json({
      status: "not_ready",
      checks: {
        database: "disconnected",
      },
    });
  }
};

/**
 * Lightweight MongoDB Atlas health/keep-alive endpoint for external monitors (e.g. UptimeRobot).
 * Reuses the existing Mongoose connection pool and executes an admin ping.
 */
const getDatabaseHealth = async (req, res) => {
  res.set("Cache-Control", "no-store");

  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return res.status(503).json({
      status: "error",
      database: "disconnected",
    });
  }

  try {
    const isHealthy = await pingAdminWithTimeout(
      mongoose.connection.db,
      READINESS_TIMEOUT_MS
    );

    if (!isHealthy) {
      return res.status(503).json({
        status: "error",
        database: "disconnected",
      });
    }

    return res.status(200).json({
      status: "ok",
      database: "connected",
    });
  } catch {
    console.error("Database health check failed: database unreachable");
    return res.status(503).json({
      status: "error",
      database: "disconnected",
    });
  }
};

module.exports = {
  getLiveness,
  getReadiness,
  getDatabaseHealth,
};
