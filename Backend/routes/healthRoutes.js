const express = require("express");
const router = express.Router();

const {
  getLiveness,
  getReadiness,
  getDatabaseHealth,
} = require("../controllers/healthController");
const { createRateLimiter } = require("../middleware/rateLimitMiddleware");

const dbHealthLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 60,
});

router.get("/live", getLiveness);
router.get("/ready", getReadiness);
router.get("/db", dbHealthLimiter, getDatabaseHealth);

module.exports = router;
