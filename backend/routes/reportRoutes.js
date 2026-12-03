const express = require("express");
const {
  getUserDashboardSummary,
  getMonthlyReport,
} = require("../controllers/reportController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/dashboard", getUserDashboardSummary);
router.get("/monthly", getMonthlyReport);

module.exports = router;
