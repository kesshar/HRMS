const express = require("express");
const router = express.Router();

const { getLiveness, getReadiness } = require("../controllers/healthController");

router.get("/live", getLiveness);
router.get("/ready", getReadiness);

module.exports = router;
