const express = require("express");
const {
  getAdminStats,
  getAllUsers,
  updateUserStatus,
  updateUserRole,
  deleteUser,
} = require("../controllers/adminController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all admin routes with JWT verification + "admin" role check
router.use(protect, authorizeRoles("admin"));

router.get("/stats", getAdminStats);
router.get("/users", getAllUsers);
router.patch("/users/:id/status", updateUserStatus);
router.patch("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteUser);

module.exports = router;
