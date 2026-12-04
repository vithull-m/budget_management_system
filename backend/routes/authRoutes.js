const express = require("express");
const {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  updateProfile,
} = require("../controllers/authController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Public authentication routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Protected route for any logged-in user (User or Admin)
router.get("/me", protect, getCurrentUser);
router.put("/profile", protect, updateProfile);

// Protected Admin-only check route to verify role-based authorization
router.get("/admin-check", protect, authorizeRoles("admin"), (req, res) => {
  res.json({
    message: "Admin access granted",
    admin: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

module.exports = router;
