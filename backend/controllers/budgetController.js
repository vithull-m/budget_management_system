const Budget = require("../models/Budget");
const Category = require("../models/Category");
const Transaction = require("../models/Transaction");
const { isValidObjectId, getMonthDateRange } = require("../utils/validators");

/**
 * Validates an optional category for a budget (must be an existing "expense" category).
 */
const validateBudgetCategory = async (categoryId) => {
  if (!categoryId) {
    return null;
  }

  if (!isValidObjectId(categoryId)) {
    const err = new Error("Invalid category ID");
    err.statusCode = 400;
    throw err;
  }

  const category = await Category.findById(categoryId);
  if (!category) {
    const err = new Error("Category not found");
    err.statusCode = 404;
    throw err;
  }

  if (category.type !== "expense") {
    const err = new Error("Budgets can only be set for 'expense' categories");
    err.statusCode = 400;
    throw err;
  }

  return category._id;
};

/**
 * Finds a budget by ID and verifies it belongs to the logged-in user.
 */
const findOwnedBudget = async (id, userId) => {
  if (!isValidObjectId(id)) {
    const err = new Error("Invalid budget ID");
    err.statusCode = 400;
    throw err;
  }

  const budget = await Budget.findById(id).populate("category", "name type");
  if (!budget) {
    const err = new Error("Budget not found");
    err.statusCode = 404;
    throw err;
  }

  if (budget.user.toString() !== userId.toString()) {
    const err = new Error("Access denied: you can only manage your own budgets");
    err.statusCode = 403;
    throw err;
  }

  return budget;
};

/**
 * @desc    Get user's monthly budgets with live spent/remaining calculations
 * @route   GET /api/budgets?month=&year=
 * @access  Private
 */
const getBudgets = async (req, res, next) => {
  try {
    const { month, year, startDate, endDate } = getMonthDateRange(
      req.query.month,
      req.query.year
    );

    const [budgets, expenseTotals] = await Promise.all([
      Budget.find({ user: req.user._id, month, year })
        .populate("category", "name type")
        .sort({ category: 1 }),
      Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            type: "expense",
            date: { $gte: startDate, $lt: endDate },
          },
        },
        {
          $group: {
            _id: "$category",
            totalSpent: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    let overallSpent = 0;
    const spentByCategory = new Map();

    for (const row of expenseTotals) {
      overallSpent += row.totalSpent;
      if (row._id) {
        spentByCategory.set(row._id.toString(), row.totalSpent);
      }
    }

    const enrichedBudgets = budgets.map((budget) => {
      const spent = budget.category
        ? spentByCategory.get(budget.category._id.toString()) || 0
        : overallSpent;
      const remaining = budget.limit - spent;
      const percentageUsed =
        budget.limit > 0 ? Math.round((spent / budget.limit) * 100) : spent > 0 ? 100 : 0;

      return {
        _id: budget._id,
        month: budget.month,
        year: budget.year,
        limit: budget.limit,
        category: budget.category,
        spent: Number(spent.toFixed(2)),
        remaining: Number(remaining.toFixed(2)),
        percentageUsed,
        isExceeded: spent > budget.limit,
        createdAt: budget.createdAt,
        updatedAt: budget.updatedAt,
      };
    });

    res.json({
      month,
      year,
      totalMonthlySpent: Number(overallSpent.toFixed(2)),
      budgets: enrichedBudgets,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

/**
 * @desc    Create a monthly budget (overall or category-specific)
 * @route   POST /api/budgets
 * @access  Private
 */
const createBudget = async (req, res, next) => {
  try {
    const { month, year, startDate: _s, endDate: _e } = getMonthDateRange(
      req.body.month,
      req.body.year
    );
    const numericLimit = Number(req.body.limit);

    if (!Number.isFinite(numericLimit) || numericLimit < 0) {
      res.status(400);
      return next(new Error("Budget limit must be a non-negative number"));
    }

    const validCategoryId = await validateBudgetCategory(req.body.category);

    const existing = await Budget.findOne({
      user: req.user._id,
      month,
      year,
      category: validCategoryId,
    });

    if (existing) {
      res.status(400);
      return next(
        new Error("A budget already exists for this month and category. Edit it instead.")
      );
    }

    const budget = await Budget.create({
      user: req.user._id,
      month,
      year,
      category: validCategoryId,
      limit: numericLimit,
    });

    const populated = await budget.populate("category", "name type");

    res.status(201).json({
      message: "Budget created successfully",
      budget: populated,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    } else if (error.name === "ValidationError") {
      res.status(400);
    }
    next(error);
  }
};

/**
 * @desc    Update an existing monthly budget owned by the user
 * @route   PUT /api/budgets/:id
 * @access  Private
 */
const updateBudget = async (req, res, next) => {
  try {
    const budget = await findOwnedBudget(req.params.id, req.user._id);

    if (req.body.limit !== undefined) {
      const numericLimit = Number(req.body.limit);
      if (!Number.isFinite(numericLimit) || numericLimit < 0) {
        res.status(400);
        return next(new Error("Budget limit must be a non-negative number"));
      }
      budget.limit = numericLimit;
    }

    if (req.body.month !== undefined || req.body.year !== undefined) {
      const { month, year } = getMonthDateRange(
        req.body.month !== undefined ? req.body.month : budget.month,
        req.body.year !== undefined ? req.body.year : budget.year
      );
      budget.month = month;
      budget.year = year;
    }

    if (req.body.category !== undefined) {
      budget.category = await validateBudgetCategory(req.body.category);
    }

    // Check duplicate if month/year/category changed
    const duplicate = await Budget.findOne({
      _id: { $ne: budget._id },
      user: req.user._id,
      month: budget.month,
      year: budget.year,
      category: budget.category,
    });

    if (duplicate) {
      res.status(400);
      return next(new Error("Another budget already exists for this month and category"));
    }

    await budget.save();
    const populated = await budget.populate("category", "name type");

    res.json({
      message: "Budget updated successfully",
      budget: populated,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    } else if (error.name === "ValidationError") {
      res.status(400);
    }
    next(error);
  }
};

/**
 * @desc    Delete a budget owned by the user
 * @route   DELETE /api/budgets/:id
 * @access  Private
 */
const deleteBudget = async (req, res, next) => {
  try {
    const budget = await findOwnedBudget(req.params.id, req.user._id);
    await budget.deleteOne();
    res.json({ message: "Budget deleted successfully" });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

module.exports = {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
};
