const User = require("../models/User");
const Category = require("../models/Category");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const { isValidObjectId } = require("../utils/validators");

/**
 * @desc    Get application-wide statistics for Admin Dashboard
 * @route   GET /api/admin/stats
 * @access  Private/Admin
 */
const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalAdmins,
      totalCategories,
      totalTransactions,
      totalBudgets,
      volumeRows,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: "admin" }),
      Category.countDocuments(),
      Transaction.countDocuments(),
      Budget.countDocuments(),
      Transaction.aggregate([
        { $group: { _id: "$type", totalAmount: { $sum: "$amount" } } },
      ]),
      User.find()
        .select("-password")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    let totalIncomeVolume = 0;
    let totalExpenseVolume = 0;
    for (const row of volumeRows) {
      if (row._id === "income") totalIncomeVolume = row.totalAmount;
      if (row._id === "expense") totalExpenseVolume = row.totalAmount;
    }

    res.json({
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        totalAdmins,
        totalCategories,
        totalTransactions,
        totalBudgets,
        totalIncomeVolume: Number(totalIncomeVolume.toFixed(2)),
        totalExpenseVolume: Number(totalExpenseVolume.toFixed(2)),
      },
      recentUsers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all registered users (with optional role/search filter and transaction count)
 * @route   GET /api/admin/users
 * @access  Private/Admin
 */
const getAllUsers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role && ["user", "admin"].includes(req.query.role)) {
      filter.role = req.query.role;
    }

    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(
        req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [users, txCounts] = await Promise.all([
      User.find(filter).select("-password").sort({ createdAt: -1 }),
      Transaction.aggregate([
        { $group: { _id: "$user", count: { $sum: 1 } } },
      ]),
    ]);

    const countByUserId = new Map(
      txCounts.map((row) => [row._id.toString(), row.count])
    );

    const enrichedUsers = users.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt,
      transactionCount: countByUserId.get(u._id.toString()) || 0,
    }));

    res.json({ users: enrichedUsers });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Activate or deactivate a user account
 * @route   PATCH /api/admin/users/:id/status
 * @access  Private/Admin
 */
const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400);
      return next(new Error("Invalid user ID"));
    }

    if (id === req.user._id.toString()) {
      res.status(400);
      return next(new Error("You cannot change your own active status"));
    }

    const user = await User.findById(id).select("-password");
    if (!user) {
      res.status(404);
      return next(new Error("User not found"));
    }

    user.isActive =
      typeof req.body.isActive === "boolean" ? req.body.isActive : !user.isActive;
    await user.save();

    res.json({
      message: `User ${user.isActive ? "activated" : "deactivated"} successfully`,
      user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a user's role (user or admin)
 * @route   PATCH /api/admin/users/:id/role
 * @access  Private/Admin
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!isValidObjectId(id)) {
      res.status(400);
      return next(new Error("Invalid user ID"));
    }

    if (!["user", "admin"].includes(role)) {
      res.status(400);
      return next(new Error("Role must be 'user' or 'admin'"));
    }

    if (id === req.user._id.toString()) {
      res.status(400);
      return next(new Error("You cannot change your own role"));
    }

    const user = await User.findById(id).select("-password");
    if (!user) {
      res.status(404);
      return next(new Error("User not found"));
    }

    user.role = role;
    await user.save();

    res.json({
      message: "User role updated successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a user and their associated transactions and budgets
 * @route   DELETE /api/admin/users/:id
 * @access  Private/Admin
 */
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400);
      return next(new Error("Invalid user ID"));
    }

    if (id === req.user._id.toString()) {
      res.status(400);
      return next(new Error("You cannot delete your own admin account"));
    }

    const user = await User.findById(id);
    if (!user) {
      res.status(404);
      return next(new Error("User not found"));
    }

    await Promise.all([
      Transaction.deleteMany({ user: id }),
      Budget.deleteMany({ user: id }),
    ]);
    await user.deleteOne();

    res.json({ message: "User and their financial records deleted successfully" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getAllUsers,
  updateUserStatus,
  updateUserRole,
  deleteUser,
};
