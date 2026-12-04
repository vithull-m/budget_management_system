const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");
const sendPasswordResetEmail = require("../utils/email");

const PASSWORD_RESET_TTL_MS = 10 * 60 * 1000;
const PASSWORD_RESET_MAX_ATTEMPTS = 5;
const PASSWORD_RESET_REQUEST_COOLDOWN_MS = 60 * 1000;

const hashResetOtp = (otp) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(otp).digest("hex");

/**
 * Creates a signed JWT token containing the user's id and role.
 */
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

/**
 * Picks only safe user fields to send back to the client.
 */
const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

/**
 * @desc    Register a new regular user
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      return next(new Error("Name, email, and password are required"));
    }

    if (password.length < 6) {
      res.status(400);
      return next(new Error("Password must be at least 6 characters"));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      res.status(400);
      return next(new Error("An account with this email already exists"));
    }

    // Always force role to "user" on public registration
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "user",
    });

    res.status(201).json({
      message: "User registered successfully",
      user: formatUserResponse(user),
      token: generateToken(user),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      res.status(400);
    }
    next(error);
  }
};

/**
 * @desc    Authenticate user or admin and return JWT token
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      return next(new Error("Email and password are required"));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      return next(new Error("Invalid email or password"));
    }

    if (!user.isActive) {
      res.status(403);
      return next(new Error("Account is deactivated. Contact an administrator."));
    }

    res.json({
      message: "Login successful",
      user: formatUserResponse(user),
      token: generateToken(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send a password reset code when the account exists
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res, next) => {
  try {
    const email = typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      res.status(400);
      return next(new Error("A valid email address is required"));
    }

    const user = await User.findOne({ email }).select("+passwordResetRequestedAt");
    const message = "If an account exists for that email, a reset code has been sent.";

    if (
      !user ||
      (user.passwordResetRequestedAt &&
        Date.now() - user.passwordResetRequestedAt.getTime() < PASSWORD_RESET_REQUEST_COOLDOWN_MS)
    ) {
      return res.json({ message });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    user.passwordResetOtpHash = hashResetOtp(otp);
    user.passwordResetExpires = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
    user.passwordResetAttempts = 0;
    user.passwordResetRequestedAt = new Date();
    await user.save();

    try {
      await sendPasswordResetEmail(user.email, otp);
    } catch (error) {
      user.passwordResetOtpHash = undefined;
      user.passwordResetExpires = undefined;
      user.passwordResetAttempts = 0;
      user.passwordResetRequestedAt = undefined;
      await user.save();
      return next(error);
    }

    return res.json({ message });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Verify a reset code and set a new password
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, password } = req.body;

    if (typeof email !== "string" || typeof otp !== "string" || typeof password !== "string") {
      res.status(400);
      return next(new Error("Email, reset code, and new password are required"));
    }

    if (!/^\d{6}$/.test(otp)) {
      res.status(400);
      return next(new Error("The reset code must be 6 digits"));
    }

    if (password.length < 6) {
      res.status(400);
      return next(new Error("Password must be at least 6 characters"));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail })
      .select(
        "+passwordResetOtpHash +passwordResetExpires +passwordResetAttempts"
      );
    const now = new Date();

    if (
      !user ||
      !user.passwordResetOtpHash ||
      !user.passwordResetExpires ||
      user.passwordResetExpires <= now ||
      user.passwordResetAttempts >= PASSWORD_RESET_MAX_ATTEMPTS
    ) {
      res.status(400);
      return next(new Error("The reset code is invalid or has expired"));
    }

    const providedHash = hashResetOtp(otp);
    const expectedHash = Buffer.from(user.passwordResetOtpHash, "hex");
    const actualHash = Buffer.from(providedHash, "hex");
    const isValidOtp =
      expectedHash.length === actualHash.length &&
      crypto.timingSafeEqual(expectedHash, actualHash);

    if (!isValidOtp) {
      await User.updateOne(
        {
          _id: user._id,
          passwordResetExpires: { $gt: now },
          passwordResetAttempts: { $lt: PASSWORD_RESET_MAX_ATTEMPTS },
        },
        { $inc: { passwordResetAttempts: 1 } }
      );
      res.status(400);
      return next(new Error("The reset code is invalid or has expired"));
    }

    user.password = password;
    user.passwordResetOtpHash = undefined;
    user.passwordResetExpires = undefined;
    user.passwordResetAttempts = 0;
    user.passwordResetRequestedAt = undefined;
    await user.save();

    return res.json({ message: "Password reset successfully. You can now log in." });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get currently logged-in user's profile
 * @route   GET /api/auth/me
 * @access  Private (User or Admin)
 */
const getCurrentUser = async (req, res) => {
  res.json({
    user: formatUserResponse(req.user),
  });
};

/**
 * @desc    Update logged-in user's or admin's name, email, or password
 * @route   PUT /api/auth/profile
 * @access  Private (User or Admin)
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, email, currentPassword, newPassword } = req.body;

    if (!currentPassword) {
      res.status(400);
      return next(new Error("Current password is required to save account changes"));
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user) {
      res.status(404);
      return next(new Error("User not found"));
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      res.status(401);
      return next(new Error("Current password is incorrect"));
    }

    if (name !== undefined) {
      if (!name.trim() || name.trim().length < 2) {
        res.status(400);
        return next(new Error("Name must be at least 2 characters"));
      }
      user.name = name.trim();
    }

    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
        res.status(400);
        return next(new Error("Please provide a valid email address"));
      }

      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (duplicate) {
        res.status(400);
        return next(new Error("This email is already used by another account"));
      }

      user.email = normalizedEmail;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        res.status(400);
        return next(new Error("New password must be at least 6 characters"));
      }
      user.password = newPassword;
    }

    await user.save();

    res.json({
      message: "Account settings updated successfully",
      user: formatUserResponse(user),
      token: generateToken(user),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      res.status(400);
    }
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  updateProfile,
};
