import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SummaryCard from "../components/SummaryCard";
import { getAdminStats } from "../services/adminService";
import { formatCurrency, formatDate } from "../utils/format";

function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getAdminStats()
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <main className="page-container">
        <p className="empty-state">Loading admin statistics...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="page-container">
        <div className="alert alert-error">{error}</div>
      </main>
    );
  }

  const { stats, recentUsers } = data;

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="page-subtitle">
            Application-wide overview of users, categories, and financial activity.
          </p>
        </div>
        <div className="form-actions">
          <Link to="/admin/users" className="btn btn-primary">
            Manage Users
          </Link>
          <Link to="/admin/categories" className="btn btn-secondary">
            Manage Categories
          </Link>
        </div>
      </div>

      <section className="stats-grid">
        <SummaryCard
          label="Registered Users"
          value={stats.totalUsers}
          subtitle={`${stats.activeUsers} active • ${stats.inactiveUsers} inactive`}
        />
        <SummaryCard
          label="Total Transactions"
          value={stats.totalTransactions}
          subtitle={`${stats.totalBudgets} monthly budgets created`}
        />
        <SummaryCard
          label="Platform Income Volume"
          value={formatCurrency(stats.totalIncomeVolume)}
          variant="income"
        />
        <SummaryCard
          label="Platform Expense Volume"
          value={formatCurrency(stats.totalExpenseVolume)}
          subtitle={`${stats.totalCategories} active categories`}
          variant="expense"
        />
      </section>

      <section className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1rem",
          }}
        >
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            Recently Registered Accounts
          </h2>
          <Link to="/admin/users" className="btn btn-secondary btn-sm">
            View All Users
          </Link>
        </div>

        {recentUsers.length === 0 ? (
          <p className="empty-state">No registered users yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {recentUsers.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className="badge badge-role">{u.role}</span>
                    </td>
                    <td>
                      <span className={`badge ${u.isActive ? "badge-income" : "badge-expense"}`}>
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboardPage;
