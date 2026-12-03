import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SummaryCard from "../components/SummaryCard";
import { getDashboardSummary } from "../services/reportService";
import { formatCurrency, formatDate, MONTH_OPTIONS } from "../utils/format";

function UserDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getDashboardSummary()
      .then((data) => setSummary(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <main className="page-container">
        <p className="empty-state">Loading dashboard...</p>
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

  const { overall, monthly, recentTransactions } = summary;
  const currentMonthLabel =
    MONTH_OPTIONS.find((m) => m.value === monthly.month)?.label || "";
  const budgetPct =
    monthly.budgetLimit > 0
      ? Math.min(100, Math.round((monthly.budgetSpent / monthly.budgetLimit) * 100))
      : 0;
  const budgetBarClass =
    monthly.budgetSpent > monthly.budgetLimit
      ? "danger"
      : budgetPct >= 80
      ? "warning"
      : "income";

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1>Personal Dashboard</h1>
          <p className="page-subtitle">
            Financial overview for {currentMonthLabel} {monthly.year} and all-time totals.
          </p>
        </div>
        <div className="form-actions">
          <Link to="/transactions" className="btn btn-primary">
            + Add Transaction
          </Link>
          <Link to="/budgets" className="btn btn-secondary">
            Manage Budgets
          </Link>
        </div>
      </div>

      <section className="stats-grid">
        <SummaryCard
          label="Total Income"
          value={formatCurrency(overall.totalIncome)}
          subtitle={`This month: ${formatCurrency(monthly.income)}`}
          variant="income"
        />
        <SummaryCard
          label="Total Expenses"
          value={formatCurrency(overall.totalExpense)}
          subtitle={`This month: ${formatCurrency(monthly.expense)}`}
          variant="expense"
        />
        <SummaryCard
          label="Current Balance"
          value={formatCurrency(overall.balance)}
          subtitle={`Savings rate: ${overall.savingsRate}%`}
        />
        <SummaryCard
          label={`${currentMonthLabel} Savings`}
          value={formatCurrency(monthly.savings)}
          subtitle={
            monthly.budgetLimit > 0
              ? `Budget left: ${formatCurrency(monthly.budgetRemaining)}`
              : "No monthly budget set"
          }
          variant={monthly.savings < 0 ? "warning" : ""}
        />
      </section>

      <section className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            {currentMonthLabel} {monthly.year} Budget Status
          </h2>
          <Link to="/budgets" className="btn btn-secondary btn-sm">
            Edit Budget
          </Link>
        </div>

        {monthly.budgetLimit <= 0 ? (
          <p className="page-subtitle" style={{ marginTop: "0.75rem" }}>
            You haven&apos;t set a budget for {currentMonthLabel} {monthly.year} yet.{" "}
            <Link to="/budgets">Set one now</Link>.
          </p>
        ) : (
          <div style={{ marginTop: "0.85rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
              <span>Spent: {formatCurrency(monthly.budgetSpent)}</span>
              <span>Limit: {formatCurrency(monthly.budgetLimit)}</span>
            </div>
            <div className="progress-track">
              <div className={`progress-fill ${budgetBarClass}`} style={{ width: `${budgetPct}%` }} />
            </div>
            <p className="page-subtitle">
              {monthly.budgetRemaining >= 0
                ? `${formatCurrency(monthly.budgetRemaining)} remaining (${budgetPct}% used)`
                : `Over budget by ${formatCurrency(Math.abs(monthly.budgetRemaining))}!`}
            </p>
          </div>
        )}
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
            Recent Transactions
          </h2>
          <Link to="/transactions" className="btn btn-secondary btn-sm">
            View All
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="empty-state">
            No transactions yet. Click &ldquo;+ Add Transaction&rdquo; to record your first income or expense.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((tx) => (
                  <tr key={tx._id}>
                    <td>{formatDate(tx.date)}</td>
                    <td>{tx.title}</td>
                    <td>{tx.category?.name || "Uncategorized"}</td>
                    <td>
                      <span className={`badge badge-${tx.type}`}>{tx.type}</span>
                    </td>
                    <td className={tx.type === "income" ? "text-income" : "text-expense"}>
                      {tx.type === "income" ? "+" : "-"}
                      {formatCurrency(tx.amount)}
                    </td>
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

export default UserDashboardPage;
