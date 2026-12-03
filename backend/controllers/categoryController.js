const Category = require("../models/Category");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const { isValidObjectId } = require("../utils/validators");

/**
 * @desc    Get all categories (optionally filtered by type=income|expense)
 * @route   GET /api/categories
 * @access  Private (User or Admin)
 */
const getCategories = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.type) {
      if (!["income", "expense"].includes(req.query.type)) {
        res.status(400);
        return next(new Error("Type must be either 'income' or 'expense'"));
      }
      filter.type = req.query.type;
    }

    const categories = await Category.find(filter).sort({ type: 1, name: 1 });
    res.json({ categories });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new category
 * @route   POST /api/categories
 * @access  Private/Admin
 */
const createCategory = async (req, res, next) => {
  try {
    const { name, type = "expense", description = "" } = req.body;

    if (!name || !name.trim()) {
      res.status(400);
      return next(new Error("Category name is required"));
    }

    if (!["income", "expense"].includes(type)) {
      res.status(400);
      return next(new Error("Category type must be 'income' or 'expense'"));
    }

    const trimmedName = name.trim();
    const duplicate = await Category.findOne({
      name: { $regex: new RegExp(`^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      type,
    });

    if (duplicate) {
      res.status(400);
      return next(new Error(`A '${type}' category named '${trimmedName}' already exists`));
    }

    const category = await Category.create({
      name: trimmedName,
      type,
      description: description.trim(),
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      res.status(400);
    }
    next(error);
  }
};

/**
 * @desc    Update an existing category
 * @route   PUT /api/categories/:id
 * @access  Private/Admin
 */
const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400);
      return next(new Error("Invalid category ID"));
    }

    const category = await Category.findById(id);
    if (!category) {
      res.status(404);
      return next(new Error("Category not found"));
    }

    const { name, type, description } = req.body;
    const nextName = name !== undefined ? name.trim() : category.name;
    const nextType = type !== undefined ? type : category.type;

    if (!nextName) {
      res.status(400);
      return next(new Error("Category name cannot be empty"));
    }

    if (!["income", "expense"].includes(nextType)) {
      res.status(400);
      return next(new Error("Category type must be 'income' or 'expense'"));
    }

    // Check duplicate against other categories
    const duplicate = await Category.findOne({
      _id: { $ne: id },
      name: { $regex: new RegExp(`^${nextName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      type: nextType,
    });

    if (duplicate) {
      res.status(400);
      return next(new Error(`A '${nextType}' category named '${nextName}' already exists`));
    }

    category.name = nextName;
    category.type = nextType;
    if (description !== undefined) {
      category.description = description.trim();
    }

    const updatedCategory = await category.save();
    res.json({
      message: "Category updated successfully",
      category: updatedCategory,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      res.status(400);
    }
    next(error);
  }
};

/**
 * @desc    Delete a category (only if not referenced by transactions or budgets)
 * @route   DELETE /api/categories/:id
 * @access  Private/Admin
 */
const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400);
      return next(new Error("Invalid category ID"));
    }

    const category = await Category.findById(id);
    if (!category) {
      res.status(404);
      return next(new Error("Category not found"));
    }

    const [usedInTransactions, usedInBudgets] = await Promise.all([
      Transaction.exists({ category: id }),
      Budget.exists({ category: id }),
    ]);

    if (usedInTransactions || usedInBudgets) {
      res.status(400);
      return next(
        new Error("Cannot delete category because it is used by existing transactions or budgets")
      );
    }

    await category.deleteOne();
    res.json({ message: "Category deleted successfully" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
