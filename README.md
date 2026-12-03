# Personal Expense & Budget Management System

A full-stack, two-tier **MERN** (MongoDB, Express.js, React.js, Node.js) application for tracking personal income, expenses, monthly budgets, and savings, with separate **User** and **Admin** roles.

## Features

### User Role
- Register and log in securely (JWT & bcrypt)
- View personal dashboard with total income, expenses, and balance
- Add, edit, and delete income and expense transactions
- Categorize transactions
- Set and monitor monthly budgets
- View simple monthly reports and charts
- Switch between Light and Dark mode

### Admin Role
- Admin login and protected Admin dashboard
- View and manage registered users
- Add, edit, and delete expense categories
- View basic application statistics

## Technology Stack
- **Frontend:** React.js (Vite), React Router, CSS
- **Backend:** Node.js, Express.js (MVC architecture)
- **Database:** MongoDB (Mongoose)
- **Authentication:** JSON Web Tokens (JWT) & bcrypt
- **API Testing:** Postman
- **Version Control:** Git & GitHub

## Project Structure

```text
budget_management_system/
├── backend/
│   ├── config/         # Database configuration
│   ├── controllers/    # Route handler logic
│   ├── middleware/     # Auth & error middleware
│   ├── models/         # Mongoose schemas/models
│   ├── routes/         # Express API routes
│   ├── .env.example    # Environment variable template
│   ├── package.json    # Backend dependencies & scripts
│   └── server.js       # Backend entry point
├── frontend/
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── pages/      # Page views (User & Admin)
│   │   ├── services/   # API call helpers
│   │   ├── styles/     # CSS files (themes & layouts)
│   │   ├── App.jsx     # Main app & routing
│   │   └── main.jsx    # React entry point
│   ├── index.html
│   ├── package.json    # Frontend dependencies & scripts
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Setup Instructions

### 1. Backend Setup
```bash
cd backend
npm install
# Create a .env file based on .env.example
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
