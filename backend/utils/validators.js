const mongoose = require("mongoose");

/**
 * Checks whether a string is a valid MongoDB ObjectId.
 */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Parses month (1-12) and year from query values, defaulting to current date.
 * Returns { month, year, startDate, endDate } or throws a validation error.
 */
const getMonthDateRange = (rawMonth, rawYear) => {
  const now = new Date();
  const month = rawMonth !== undefined ? Number(rawMonth) : now.getMonth() + 1;
  const year = rawYear !== undefined ? Number(rawYear) : now.getFullYear();

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    const err = new Error("Month must be an integer between 1 and 12");
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    const err = new Error("Year must be an integer between 2000 and 2100");
    err.statusCode = 400;
    throw err;
  }

  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));

  return { month, year, startDate, endDate };
};

module.exports = { isValidObjectId, getMonthDateRange };
