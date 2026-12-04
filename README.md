# Personal Expense & Budget Management System

A beginner-friendly full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application for tracking personal income, expenses, monthly budgets, and savings, with separate **User** and **Admin** dashboards.

---

## Features

### User Role
- Register and log in securely with JWT and `bcryptjs`
- Personal Dashboard with all-time totals, monthly savings, budget progress, and recent transactions
- Add, edit, delete, search, and filter Income and Expense transactions
- Categorize transactions using Admin-managed categories
- Set and track Monthly Budgets (overall or per expense category)
- View Monthly Reports with 6-month Income vs Expense bar chart and category breakdowns
- Switch between Light and Dark Mode

### Admin Role
- Protected Admin login and Admin Dashboard with platform statistics
- View all registered users, activate/deactivate accounts, update roles, or delete users
- Add, edit, and delete Income/Expense categories (with safety checks if in use)

---

## Technology Stack
- **Frontend:** React.js (Vite), React Router, CSS (Light & Dark themes)
- **Backend:** Node.js, Express.js (MVC architecture)
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens (JWT) & bcryptjs
- **API Testing:** Postman
- **Version Control:** Git & GitHub

---

## Project Structure

```text
budget_management_system/
├── backend/
│   ├── config/
│   │   ├── db.js                  # MongoDB connection
│   │   └── seed.js                # Seeds the default Admin
│   ├── controllers/               # MVC request handlers
│   ├── middleware/
│   │   ├── authMiddleware.js      # JWT verification & role authorization
│   │   └── errorMiddleware.js     # 404 & JSON error handler
│   ├── models/                    # User, Category, Transaction, Budget schemas
│   ├── routes/                    # Express route definitions
│   ├── utils/validators.js        # ObjectId & month date-range helpers
│   ├── .env.example               # Backend environment template
│   ├── package.json
│   └── server.js                  # Express app entry point
├── frontend/
│   ├── src/
│   │   ├── components/            # Navbar, ProtectedRoute, SummaryCard, Forms, Charts
│   │   ├── context/               # AuthContext & ThemeContext
│   │   ├── pages/                 # User & Admin pages
│   │   ├── services/              # Fetch API client & feature services
│   │   ├── styles/index.css       # Light/Dark mode variables & responsive CSS
│   │   ├── utils/format.js        # Currency & date formatters
│   │   ├── App.jsx                # Application routes
│   │   └── main.jsx               # React root entry point
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Setup Instructions

### Prerequisites
- Node.js (v20+)
- MongoDB running locally on `127.0.0.1:27017` (or a MongoDB Atlas connection string)

### 1. Backend Setup
```bash
cd backend
npm install
```
Copy `backend/.env.example` to `backend/.env` and set your own `MONGO_URI`, `JWT_SECRET`, and initial Admin credentials (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).
Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and optionally `SMTP_FROM` to enable password reset emails.

Start the backend server:
```bash
npm run dev
```
On startup, the server connects to MongoDB and automatically seeds the default Admin account if it does not exist.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser.

---

## API Endpoints Reference (For Postman Testing)

| Area | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET /api/health` | Public | Verify server & MongoDB connection |
| Auth | `POST /api/auth/register` | Public | Register a new regular user |
| Auth | `POST /api/auth/login` | Public | Login as User or Admin |
| Auth | `POST /api/auth/forgot-password` | Public | Email a one-time password reset code |
| Auth | `POST /api/auth/reset-password` | Public | Set a new password using the emailed code |
| Auth | `GET /api/auth/me` | Private | Get current user profile |
| Categories | `GET /api/categories` | Private | List categories (`?type=income\|expense`) |
| Categories | `POST /api/categories` | Admin | Create category |
| Categories | `PUT /api/categories/:id` | Admin | Update category |
| Categories | `DELETE /api/categories/:id` | Admin | Delete unused category |
| Transactions | `GET /api/transactions` | Private | List own transactions + totals |
| Transactions | `POST /api/transactions` | Private | Add income or expense |
| Transactions | `PUT /api/transactions/:id` | Private | Edit own transaction |
| Transactions | `DELETE /api/transactions/:id` | Private | Delete own transaction |
| Budgets | `GET /api/budgets?month=&year=` | Private | List budgets with live spent/remaining |
| Budgets | `POST /api/budgets` | Private | Create monthly budget |
| Budgets | `PUT /api/budgets/:id` | Private | Update budget |
| Budgets | `DELETE /api/budgets/:id` | Private | Delete budget |
| Reports | `GET /api/reports/dashboard` | Private | Dashboard summary & recent 5 items |
| Reports | `GET /api/reports/monthly` | Private | Category breakdown & 6-month trend |
| Admin | `GET /api/admin/stats` | Admin | Platform-wide statistics |
| Admin | `GET /api/admin/users` | Admin | List users (`?role=&search=`) |
| Admin | `PATCH /api/admin/users/:id/status` | Admin | Activate or deactivate user |
| Admin | `PATCH /api/admin/users/:id/role` | Admin | Change user role |
| Admin | `DELETE /api/admin/users/:id` | Admin | Delete user and their records |

> **Security Note:** Never commit `.env` files, passwords, or `JWT_SECRET` values to GitHub. `.gitignore` is pre-configured to exclude all `.env` and `node_modules` directories.
