const DEFAULT_WINDOW_MS = 60 * 1000;
const DEFAULT_MAX_REQUESTS = 60;
const MAX_TRACKED_CLIENTS = 5000;

const getClientKey = (req) => {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
};

/**
 * Lightweight in-memory fixed-window rate limiter for public health endpoints.
 * Protects shared MongoDB Atlas M0 resources from abusive request floods
 * without blocking legitimate external monitors such as UptimeRobot.
 */
const createRateLimiter = ({
  windowMs = DEFAULT_WINDOW_MS,
  maxRequests = DEFAULT_MAX_REQUESTS,
} = {}) => {
  const buckets = new Map();

  const pruneExpired = (now) => {
    for (const [key, entry] of buckets.entries()) {
      if (now >= entry.resetAt) {
        buckets.delete(key);
      }
    }
  };

  return (req, res, next) => {
    const now = Date.now();
    if (buckets.size >= MAX_TRACKED_CLIENTS) {
      pruneExpired(now);
      if (buckets.size >= MAX_TRACKED_CLIENTS) {
        buckets.clear();
      }
    }

    const key = getClientKey(req);
    const existing = buckets.get(key);

    if (!existing || now >= existing.resetAt) {
      const resetAt = now + windowMs;
      buckets.set(key, { count: 1, resetAt });
      res.set("X-RateLimit-Limit", String(maxRequests));
      res.set("X-RateLimit-Remaining", String(Math.max(0, maxRequests - 1)));
      return next();
    }

    existing.count += 1;
    const remaining = Math.max(0, maxRequests - existing.count);
    res.set("X-RateLimit-Limit", String(maxRequests));
    res.set("X-RateLimit-Remaining", String(remaining));

    if (existing.count > maxRequests) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000)
      );
      res.set("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        status: "rate_limited",
      });
    }

    return next();
  };
};

module.exports = { createRateLimiter };
