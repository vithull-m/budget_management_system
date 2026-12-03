import { useEffect, useState } from "react";
import {
  createBudget,
  deleteBudget,
  getBudgets,
  updateBudget,
} from "../services/budgetService";
import { getCategories } from "../services/transactionService";
import { formatCurrency, MONTH_OPTIONS } from "../utils/format";

function BudgetsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [budgets, setBudgets] = useState([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [expenseCategories, setExpenseCategories] = useState([]);

  // Form state
  const [editingId, setEditingId] = useState(null);
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadBudgets = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getBudgets(month, year);
      setBudgets(data.budgets);
      setTotalSpent(data.totalMonthlySpent);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getCategories("expense")
      .then((data) => setExpenseCategories(data.categories))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadBudgets();
  }, [month, year]);

  const resetForm = () => {
    setEditingId(null);
    setCategory("");
    setLimit("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFeedback("");

    const numericLimit = Number(limit);
    if (!Number.isFinite(numericLimit) || numericLimit < 0) {
      setError("Please enter a valid non-negative budget limit.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        month: Number(month),
        year: Number(year),
        category: category || null,
        limit: numericLimit,
      };

      if (editingId) {
        await updateBudget(editingId, payload);
        setFeedback("Budget updated successfully.");
      } else {
        await createBudget(payload);
        setFeedback("Budget created successfully.");
      }

      resetForm();
      await loadBudgets();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (budget) => {
    setEditingId(budget._id);
    setCategory(budget.category?._id || "");
    setLimit(String(budget.limit));
    setFeedback("");
    setError("");
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this monthly budget?")) return;
    setError("");
    setFeedback("");
    try {
      await deleteBudget(id);
      if (editingId === id) resetForm();
      setFeedback("Budget deleted.");
      await loadBudgets();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1>Monthly Budgets</h1>
          <p className="page-subtitle">
            Set overall or category-level spending limits and track your monthly progress.
          </p>
        </div>

        <div className="form-actions">
          <select
            aria-label="Select month"
            className="form-control"
            style={{ width: "auto" }}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <input
            aria-label="Select year"
            type="number"
            className="form-control"
            style={{ width: "100px" }}
            value={year}
            min="2000"
            max="2100"
            onChange={(e) => setYear(Number(e.target.value))}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <form onSubmit={handleSubmit} className="card">
        <h2 className="card-title">{editingId ? "Edit Budget" : "Set Monthly Budget"}</h2>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="budget-category">Scope / Category</label>
            <select
              id="budget-category"
              className="form-control"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Overall Monthly Budget</option>
              {expenseCategories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="budget-limit">Monthly Limit</label>
            <input
              id="budget-limit"
              type="number"
              min="0"
              step="0.01"
              className="form-control"
              placeholder="e.g., 1500"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Saving..." : editingId ? "Update Budget" : "Save Budget"}
          </button>
          {editingId && (
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            marginBottom: "1rem",
          }}
        >
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            Budgets for {MONTH_OPTIONS.find((m) => m.value === month)?.label} {year}
          </h2>
          <span className="page-subtitle">
            Total Spent This Month: <strong>{formatCurrency(totalSpent)}</strong>
          </span>
        </div>

        {loading ? (
          <p className="empty-state">Loading budgets...</p>
        ) : budgets.length === 0 ? (
          <p className="empty-state">
            No budgets set for this month yet. Use the form above to add one.
          </p>
        ) : (
          <div className="two-col-grid">
            {budgets.map((b) => {
              const barWidth = Math.min(100, b.percentageUsed);
              const barClass = b.isExceeded
                ? "danger"
                : b.percentageUsed >= 80
                ? "warning"
                : "income";

              return (
                <div key={b._id} className="card" style={{ marginBottom: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                    <strong>{b.category ? b.category.name : "Overall Monthly Budget"}</strong>
                    <span className={`badge ${b.isExceeded ? "badge-expense" : "badge-income"}`}>
                      {b.percentageUsed}% used
                    </span>
                  </div>

                  <div className="progress-track">
                    <div className={`progress-fill ${barClass}`} style={{ width: `${barWidth}%` }} />
                  </div>

                  <p className="page-subtitle" style={{ marginBottom: "0.75rem" }}>
                    Spent {formatCurrency(b.spent)} of {formatCurrency(b.limit)} •{" "}
                    {b.remaining >= 0
                      ? `${formatCurrency(b.remaining)} left`
                      : `Over by ${formatCurrency(Math.abs(b.remaining))}`}
                  </p>

                  <div className="form-actions" style={{ marginTop: 0 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => startEdit(b)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(b._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default BudgetsPage;
