const path = require("path");
const dotenv = require("dotenv");
const connectDB = require("./db");
const User = require("../models/User");
const Category = require("../models/Category");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const resetDatabase = async () => {
  await connectDB();

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "System Admin";

  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env");
  }

  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: "admin",
    });
  } else {
    adminUser.name = adminName;
    adminUser.password = adminPassword;
    adminUser.role = "admin";
    adminUser.isActive = true;
    await adminUser.save();
  }

  await Promise.all([
    Transaction.deleteMany({}),
    Budget.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({ _id: { $ne: adminUser._id } }),
  ]);

  console.log(`Database reset complete. Preserved admin: ${adminEmail}`);
};

if (require.main === module) {
  resetDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(`Database reset failed: ${error.message}`);
      process.exit(1);
    });
}

module.exports = resetDatabase;
