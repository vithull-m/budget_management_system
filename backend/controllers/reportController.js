const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const { getMonthDateRange } = require("../utils/validators");

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Groups transactions by category for a given date range and transaction type.
 */
const aggregateByCategory = async (userId, type, startDate, endDate) => {
  const rows = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        type,
        date: { $gte: startDate, $lt: endDate },
      },
    },
    {
      $group: {
        _id: "$category",
        totalAmount: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: "categories",
        localField: "_id",
        foreignField: "_id",
        as: "categoryInfo",
      },
    },
    {
      $unwind: {
        path: "$categoryInfo",
        preserveNullAndEmptyArrays: true,
      },
    },
    { $sort: { totalAmount: -1 } },
  ]);

  const grandTotal = rows.reduce((sum, r) => sum + r.totalAmount, 0);

  return rows.map((row) => ({
    categoryId: row._id,
    categoryName: row.categoryInfo?.name || "Uncategorized",
    totalAmount: Number(row.totalAmount.toFixed(2)),
    count: row.count,
    percentage: grandTotal > 0 ? Math.round((row.totalAmount / grandTotal) * 100) : 0,
  }));
};

/**
 * @desc    Get summary data for the User Dashboard
 * @route   GET /api/reports/dashboard?month=&year=
 * @access  Private
 */
const getUserDashboardSummary = async (req, res, next) => {
  try {
    const { month, year, startDate, endDate } = getMonthDateRange(
      req.query.month,
      req.query.year
    );

    const [overallRows, monthlyRows, budgets, recentTransactions] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: req.user._id } },
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]),
      Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            date: { $gte: startDate, $lt: endDate },
          },
        },
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]),
      Budget.find({ user: req.user._id, month, year }),
      Transaction.find({ user: req.user._id })
        .populate("category", "name type")
        .sort({ date: -1, createdAt: -1 })
        .limit(5),
    ]);

    const toTotalsMap = (rows) => {
      const map = { income: 0, expense: 0 };
      for (const r of rows) {
        map[r._id] = r.total;
      }
      return map;
    };

    const overallMap = toTotalsMap(overallRows);
    const monthlyMap = toTotalsMap(monthlyRows);

    const balance = overallMap.income - overallMap.expense;
    const savingsRate =
      overallMap.income > 0
        ? Math.round(((overallMap.income - overallMap.expense) / overallMap.income) * 100)
        : 0;

    // Prefer overall monthly budget (category === null) if set; else sum category budgets
    const overallBudget = budgets.find((b) => b.category === null);
    const budgetLimit = overallBudget
      ? overallBudget.limit
      : budgets.reduce((sum, b) => sum + b.limit, 0);

    res.json({
      overall: {
        totalIncome: Number(overallMap.income.toFixed(2)),
        totalExpense: Number(overallMap.expense.toFixed(2)),
        balance: Number(balance.toFixed(2)),
        savingsRate,
      },
      monthly: {
        month,
        year,
        income: Number(monthlyMap.income.toFixed(2)),
        expense: Number(monthlyMap.expense.toFixed(2)),
        savings: Number((monthlyMap.income - monthlyMap.expense).toFixed(2)),
        budgetLimit: Number(budgetLimit.toFixed(2)),
        budgetSpent: Number(monthlyMap.expense.toFixed(2)),
        budgetRemaining: Number((budgetLimit - monthlyMap.expense).toFixed(2)),
      },
      recentTransactions,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

/**
 * @desc    Get detailed monthly report (category breakdown + 6-month trend for charts)
 * @route   GET /api/reports/monthly?month=&year=
 * @access  Private
 */
const getMonthlyReport = async (req, res, next) => {
  try {
    const { month, year, startDate, endDate } = getMonthDateRange(
      req.query.month,
      req.query.year
    );

    // 6-month trend window ending at (month, year)
    const trendStart = new Date(Date.UTC(year, month - 6, 1, 0, 0, 0, 0));

    const [expensesByCategory, incomeByCategory, trendRows] = await Promise.all([
      aggregateByCategory(req.user._id, "expense", startDate, endDate),
      aggregateByCategory(req.user._id, "income", startDate, endDate),
      Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            date: { $gte: trendStart, $lt: endDate },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
              type: "$type",
            },
            total: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const totalIncome = incomeByCategory.reduce((sum, c) => sum + c.totalAmount, 0);
    const totalExpense = expensesByCategory.reduce((sum, c) => sum + c.totalAmount, 0);

    // Build all 6 calendar months in chronological order even if some have 0 transactions
    const trendMap = new Map();
    for (const row of trendRows) {
      const key = `${row._id.year}-${row._id.month}`;
      if (!trendMap.has(key)) {
        trendMap.set(key, { income: 0, expense: 0 });
      }
      trendMap.get(key)[row._id.type] = row.total;
    }

    const monthlyTrend = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(Date.UTC(year, month - 1 - offset, 1));
      const m = d.getUTCMonth() + 1;
      const y = d.getUTCFullYear();
      const entry = trendMap.get(`${y}-${m}`) || { income: 0, expense: 0 };

      monthlyTrend.push({
        month: m,
        year: y,
        label: `${MONTH_NAMES[m - 1]} ${y}`,
        income: Number(entry.income.toFixed(2)),
        expense: Number(entry.expense.toFixed(2)),
        savings: Number((entry.income - entry.expense).toFixed(2)),
      });
    }

    res.json({
      summary: {
        month,
        year,
        totalIncome: Number(totalIncome.toFixed(2)),
        totalExpense: Number(totalExpense.toFixed(2)),
        netSavings: Number((totalIncome - totalExpense).toFixed(2)),
      },
      expensesByCategory,
      incomeByCategory,
      monthlyTrend,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

module.exports = {
  getUserDashboardSummary,
  getMonthlyReport,
};
