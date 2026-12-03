const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Verifies the Bearer JWT token in the Authorization header
 * and attaches the authenticated user to req.user.
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401);
      return next(new Error("Not authorized: missing token"));
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      res.status(401);
      return next(new Error("Not authorized: user not found"));
    }

    if (!user.isActive) {
      res.status(403);
      return next(new Error("Account is deactivated. Contact an administrator."));
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401);
    next(new Error("Not authorized: invalid or expired token"));
  }
};

/**
 * Restricts route access to users whose role matches one of the allowed roles.
 * Must be used after the protect middleware.
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403);
      return next(new Error("Access denied: insufficient permissions"));
    }
    next();
  };
};

module.exports = { protect, authorizeRoles };
