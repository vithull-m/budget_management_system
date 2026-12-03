const path = require("path");
const dotenv = require("dotenv");
const connectDB = require("./db");
const User = require("../models/User");

/**
 * Seeds the initial Admin user (from .env) if not present.
 * Safe to run multiple times without creating duplicates.
 */
const seedDefaults = async () => {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "System Admin";

  let adminUser = null;

  if (adminEmail && adminPassword) {
    adminUser = await User.findOne({ email: adminEmail });
    if (!adminUser) {
      adminUser = await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: "admin",
      });
      console.log(`Seeded default admin account: ${adminEmail}`);
    }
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
