import { useEffect, useState } from "react";
import SummaryCard from "../components/SummaryCard";
import TransactionForm from "../components/TransactionForm";
import {
  createTransaction,
  deleteTransaction,
  getCategories,
  getTransactions,
  updateTransaction,
} from "../services/transactionService";
import { formatCurrency, formatDate, MONTH_OPTIONS } from "../utils/format";

function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, balance: 0 });
  const [categories, setCategories] = useState([]);
  const [editingTx, setEditingTx] = useState(null);

  // Filters
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [yearFilter, setYearFilter] = useState(String(new Date().getFullYear()));
  const [searchFilter, setSearchFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadCategories = async () => {
    const data = await getCategories();
    setCategories(data.categories);
  };

  const loadTransactions = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        type: typeFilter,
        category: categoryFilter,
        search: searchFilter,
      };
      if (monthFilter) {
        params.month = monthFilter;
        params.year = yearFilter || new Date().getFullYear();
      }
      const data = await getTransactions(params);
      setTransactions(data.transactions);
      setSummary(data.summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories().catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [typeFilter, categoryFilter, monthFilter, yearFilter, searchFilter]);

  const handleSave = async (payload) => {
    setSubmitting(true);
    setFeedback("");
    try {
      if (editingTx) {
        await updateTransaction(editingTx._id, payload);
        setFeedback("Transaction updated.");
        setEditingTx(null);
      } else {
        await createTransaction(payload);
        setFeedback("Transaction added.");
      }
      await loadTransactions();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this transaction?")) return;
    setError("");
    setFeedback("");
    try {
      await deleteTransaction(id);
      if (editingTx?._id === id) setEditingTx(null);
      setFeedback("Transaction deleted.");
      await loadTransactions();
    } catch (err) {
      setError(err.message);
    }
  };

  const resetFilters = () => {
    setTypeFilter("");
    setCategoryFilter("");
    setMonthFilter("");
    setYearFilter(String(new Date().getFullYear()));
    setSearchFilter("");
  };

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1>Income &amp; Expenses</h1>
          <p className="page-subtitle">Add, edit, filter, and categorize your transactions.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <TransactionForm
        categories={categories}
        initialData={editingTx}
        onSubmit={handleSave}
        onCancel={() => setEditingTx(null)}
        submitting={submitting}
      />

      <section className="stats-grid">
        <SummaryCard
          label="Filtered Income"
          value={formatCurrency(summary.totalIncome)}
          variant="income"
        />
        <SummaryCard
          label="Filtered Expenses"
          value={formatCurrency(summary.totalExpense)}
          variant="expense"
        />
        <SummaryCard
          label="Filtered Net Balance"
          value={formatCurrency(summary.balance)}
        />
      </section>

      <section className="card">
        <h2 className="card-title">Transaction History</h2>

        <div className="filter-bar">
          <div className="form-group">
            <label htmlFor="filter-search">Search</label>
            <input
              id="filter-search"
              type="text"
              className="form-control"
              placeholder="Title or notes..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-type">Type</label>
            <select
              id="filter-type"
              className="form-control"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="form-control"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name} ({cat.type})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-month">Month</label>
            <select
              id="filter-month"
              className="form-control"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
            >
              <option value="">All Months</option>
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {monthFilter && (
            <div className="form-group">
              <label htmlFor="filter-year">Year</label>
              <input
                id="filter-year"
                type="number"
                className="form-control"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                min="2000"
                max="2100"
              />
            </div>
          )}

          <button type="button" className="btn btn-secondary" onClick={resetFilters}>
            Reset
          </button>
        </div>

        {loading ? (
          <p className="empty-state">Loading transactions...</p>
        ) : transactions.length === 0 ? (
          <p className="empty-state">No matching transactions found.</p>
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
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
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
                    <td>{tx.notes || "-"}</td>
                    <td>
                      <div className="form-actions" style={{ marginTop: 0 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingTx(tx)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(tx._id)}
                        >
                          Delete
                        </button>
                      </div>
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

export default TransactionsPage;
