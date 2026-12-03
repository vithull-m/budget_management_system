const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

// Load environment variables from .env file
dotenv.config();

const app = express();

// Built-in middleware to parse JSON request bodies
app.use(express.json());
// Allow requests from the React frontend
app.use(cors());

// Basic health-check route for Phase 1 verification
app.get("/", (req, res) => {
  res.json({
    message: "Personal Expense & Budget Management System API is running",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
