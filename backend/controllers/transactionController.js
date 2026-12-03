const Transaction = require("../models/Transaction");
const Category = require("../models/Category");
const { isValidObjectId, getMonthDateRange } = require("../utils/validators");

/**
 * Finds a transaction by ID and ensures it belongs to the logged-in user.
 */
const findOwnedTransaction = async (id, userId) => {
  if (!isValidObjectId(id)) {
    const err = new Error("Invalid transaction ID");
    err.statusCode = 400;
    throw err;
  }

  const transaction = await Transaction.findById(id).populate("category", "name type");
  if (!transaction) {
    const err = new Error("Transaction not found");
    err.statusCode = 404;
    throw err;
  }

  if (transaction.user.toString() !== userId.toString()) {
    const err = new Error("Access denied: you can only access your own transactions");
    err.statusCode = 403;
    throw err;
  }

  return transaction;
};

/**
 * Validates that the referenced category exists and matches the transaction type.
 */
const validateCategoryForType = async (categoryId, type) => {
  if (!isValidObjectId(categoryId)) {
    const err = new Error("Invalid category ID");
    err.statusCode = 400;
    throw err;
  }

  const category = await Category.findById(categoryId);
  if (!category) {
    const err = new Error("Selected category does not exist");
    err.statusCode = 404;
    throw err;
  }

  if (category.type !== type) {
    const err = new Error(
      `Category '${category.name}' is for '${category.type}', not '${type}'`
    );
    err.statusCode = 400;
    throw err;
  }

  return category;
};

/**
 * @desc    Get all transactions for the logged-in user (with optional filters)
 * @route   GET /api/transactions
 * @access  Private
 */
const getTransactions = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };

    if (req.query.type) {
      if (!["income", "expense"].includes(req.query.type)) {
        res.status(400);
        return next(new Error("Type filter must be 'income' or 'expense'"));
      }
      filter.type = req.query.type;
    }

    if (req.query.category) {
      if (!isValidObjectId(req.query.category)) {
        res.status(400);
        return next(new Error("Invalid category filter ID"));
      }
      filter.category = req.query.category;
    }

    if (req.query.month !== undefined || req.query.year !== undefined) {
      const { startDate, endDate } = getMonthDateRange(req.query.month, req.query.year);
      filter.date = { $gte: startDate, $lt: endDate };
    }

    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: regex }, { notes: regex }];
    }

    const transactions = await Transaction.find(filter)
      .populate("category", "name type")
      .sort({ date: -1, createdAt: -1 });

    let totalIncome = 0;
    let totalExpense = 0;
    for (const item of transactions) {
      if (item.type === "income") {
        totalIncome += item.amount;
      } else {
        totalExpense += item.amount;
      }
    }

    res.json({
      transactions,
      summary: {
        totalIncome: Number(totalIncome.toFixed(2)),
        totalExpense: Number(totalExpense.toFixed(2)),
        balance: Number((totalIncome - totalExpense).toFixed(2)),
      },
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

/**
 * @desc    Get a single transaction by ID
 * @route   GET /api/transactions/:id
 * @access  Private
 */
const getTransactionById = async (req, res, next) => {
  try {
    const transaction = await findOwnedTransaction(req.params.id, req.user._id);
    res.json({ transaction });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

/**
 * @desc    Create a new income or expense transaction
 * @route   POST /api/transactions
 * @access  Private
 */
const createTransaction = async (req, res, next) => {
  try {
    const { type, title, amount, category, date, notes = "" } = req.body;

    if (!type || !["income", "expense"].includes(type)) {
      res.status(400);
      return next(new Error("Transaction type must be 'income' or 'expense'"));
    }

    if (!title || !title.trim()) {
      res.status(400);
      return next(new Error("Title is required"));
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      res.status(400);
      return next(new Error("Amount must be a number greater than 0"));
    }

    if (!category) {
      res.status(400);
      return next(new Error("Category is required"));
    }

    await validateCategoryForType(category, type);

    const parsedDate = date ? new Date(date) : new Date();
    if (Number.isNaN(parsedDate.getTime())) {
      res.status(400);
      return next(new Error("Invalid transaction date"));
    }

    const created = await Transaction.create({
      user: req.user._id,
      type,
      title: title.trim(),
      amount: numericAmount,
      category,
      date: parsedDate,
      notes: notes.trim(),
    });

    const populated = await created.populate("category", "name type");

    res.status(201).json({
      message: "Transaction added successfully",
      transaction: populated,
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
 * @desc    Update an existing transaction owned by the user
 * @route   PUT /api/transactions/:id
 * @access  Private
 */
const updateTransaction = async (req, res, next) => {
  try {
    const transaction = await findOwnedTransaction(req.params.id, req.user._id);

    const { type, title, amount, category, date, notes } = req.body;

    const nextType = type !== undefined ? type : transaction.type;
    if (!["income", "expense"].includes(nextType)) {
      res.status(400);
      return next(new Error("Transaction type must be 'income' or 'expense'"));
    }

    const nextCategoryId = category !== undefined ? category : transaction.category._id;
    await validateCategoryForType(nextCategoryId, nextType);

    if (title !== undefined) {
      if (!title.trim()) {
        res.status(400);
        return next(new Error("Title cannot be empty"));
      }
      transaction.title = title.trim();
    }

    if (amount !== undefined) {
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        res.status(400);
        return next(new Error("Amount must be a number greater than 0"));
      }
      transaction.amount = numericAmount;
    }

    if (date !== undefined) {
      const parsedDate = new Date(date);
      if (Number.isNaN(parsedDate.getTime())) {
        res.status(400);
        return next(new Error("Invalid transaction date"));
      }
      transaction.date = parsedDate;
    }

    if (notes !== undefined) {
      transaction.notes = notes.trim();
    }

    transaction.type = nextType;
    transaction.category = nextCategoryId;

    await transaction.save();
    const populated = await transaction.populate("category", "name type");

    res.json({
      message: "Transaction updated successfully",
      transaction: populated,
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
 * @desc    Delete a transaction owned by the user
 * @route   DELETE /api/transactions/:id
 * @access  Private
 */
const deleteTransaction = async (req, res, next) => {
  try {
    const transaction = await findOwnedTransaction(req.params.id, req.user._id);
    await transaction.deleteOne();
    res.json({ message: "Transaction deleted successfully" });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

module.exports = {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
