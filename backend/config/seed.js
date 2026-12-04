const path = require("path");
const dotenv = require("dotenv");
const connectDB = require("./db");
const User = require("../models/User");

/**
 * Seeds the initial Admin user (from .env) if no admin exists yet.
 * If SYNC_ADMIN_FROM_ENV=true is set, syncs the primary admin's email & password from .env.
 */
const seedDefaults = async () => {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "System Admin";

  if (!adminEmail || !adminPassword) {
    return;
  }

  const existingAdmin = await User.findOne({ role: "admin" });

  if (!existingAdmin) {
    await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: "admin",
    });
    console.log(`Seeded default admin account: ${adminEmail}`);
    return;
  }

  if (process.env.SYNC_ADMIN_FROM_ENV === "true") {
    existingAdmin.name = adminName;
    existingAdmin.email = adminEmail;
    existingAdmin.password = adminPassword;
    existingAdmin.isActive = true;
    await existingAdmin.save();
    console.log(`Synced admin account from .env: ${adminEmail}`);
  }
};

// Allow running directly via `npm run seed`
if (require.main === module) {
  dotenv.config({ path: path.resolve(__dirname, "../.env") });
  connectDB()
    .then(seedDefaults)
    .then(() => {
      console.log("Seeding finished.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seeding failed:", err.message);
      process.exit(1);
    });
}

module.exports = seedDefaults;
