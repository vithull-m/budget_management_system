const path = require("path");
const dotenv = require("dotenv");
const connectDB = require("./db");
const User = require("../models/User");
const Category = require("../models/Category");

const DEFAULT_CATEGORIES = [
  { name: "Salary", type: "income", description: "Regular monthly salary" },
  { name: "Freelance", type: "income", description: "Side projects and freelance work" },
  { name: "Investments", type: "income", description: "Dividends, interest, or returns" },
  { name: "Other Income", type: "income", description: "Miscellaneous income" },
  { name: "Food & Dining", type: "expense", description: "Groceries, restaurants, and cafes" },
  { name: "Rent & Housing", type: "expense", description: "Monthly rent, mortgage, or maintenance" },
  { name: "Transportation", type: "expense", description: "Fuel, public transit, and ride shares" },
  { name: "Utilities", type: "expense", description: "Electricity, water, internet, and phone" },
  { name: "Entertainment", type: "expense", description: "Movies, streaming, and hobbies" },
  { name: "Healthcare", type: "expense", description: "Medical bills and pharmacy" },
  { name: "Shopping", type: "expense", description: "Clothing, electronics, and personal items" },
  { name: "Other Expense", type: "expense", description: "Miscellaneous expenses" },
];

/**
 * Seeds an initial Admin user (from .env) and default categories if not present.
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

  const categoryCount = await Category.countDocuments();
  if (categoryCount === 0) {
    const categoriesToInsert = DEFAULT_CATEGORIES.map((cat) => ({
      ...cat,
      createdBy: adminUser ? adminUser._id : null,
    }));
    await Category.insertMany(categoriesToInsert);
    console.log(`Seeded ${categoriesToInsert.length} default categories`);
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
