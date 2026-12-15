const express = require("express");
const router = express.Router();

const {
  getLiveness,
  getReadiness,
  getDatabaseHealth,
} = require("../controllers/healthController");

/**
 * Lightweight fixed-window rate limiter to protect /health/db from request bursts
 * without impacting periodic external uptime monitors.
 */
const createHealthRateLimiter = ({ windowMs = 60_000, maxRequests = 30 } = {}) => {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || "unknown";

    if (hits.size > 500) {
      for (const [entryKey, entry] of hits.entries()) {
        if (entry.resetAt <= now) hits.delete(entryKey);
      }
    }

    const current = hits.get(key);
    if (!current || current.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (current.count >= maxRequests) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((current.resetAt - now) / 1000)
      );
      res.set("Retry-After", String(retryAfterSeconds));
      res.set("Cache-Control", "no-store");
      return res.status(429).json({
        status: "error",
        message: "Too many requests",
      });
    }

    current.count += 1;
    return next();
  };
};

const dbHealthLimiter = createHealthRateLimiter();

router.get("/live", getLiveness);
router.get("/ready", getReadiness);
router.get("/db", dbHealthLimiter, getDatabaseHealth);

module.exports = router;
module.exports.createHealthRateLimiter = createHealthRateLimiter;
