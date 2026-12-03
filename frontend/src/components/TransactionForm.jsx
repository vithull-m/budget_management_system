import { useEffect, useState } from "react";
import { toDateInputValue } from "../utils/format";

function TransactionForm({ categories, initialData, onSubmit, onCancel, submitting }) {
  const [type, setType] = useState(initialData?.type || "expense");
  const [title, setTitle] = useState(initialData?.title || "");
  const [amount, setAmount] = useState(initialData?.amount || "");
  const [category, setCategory] = useState(initialData?.category?._id || "");
  const [date, setDate] = useState(toDateInputValue(initialData?.date));
  const [notes, setNotes] = useState(initialData?.notes || "");
  const [error, setError] = useState("");

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (initialData) {
      setType(initialData.type);
      setTitle(initialData.title);
      setAmount(initialData.amount);
      setCategory(initialData.category?._id || "");
      setDate(toDateInputValue(initialData.date));
      setNotes(initialData.notes || "");
    } else {
      setType("expense");
      setTitle("");
      setAmount("");
      setCategory("");
      setDate(toDateInputValue());
      setNotes("");
    }
    setError("");
  }, [initialData]);

  // Keep category aligned when switching between income and expense
  useEffect(() => {
    const valid = filteredCategories.some((c) => c._id === category);
    if (!valid) {
      setCategory(filteredCategories[0]?._id || "");
    }
  }, [type, categories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!title.trim() || !amount || Number(amount) <= 0 || !category) {
      setError("Please enter a title, positive amount, and category.");
      return;
    }

    try {
      await onSubmit({
        type,
        title: title.trim(),
        amount: Number(amount),
        category,
        date,
        notes: notes.trim(),
      });

      if (!initialData) {
        setTitle("");
        setAmount("");
        setNotes("");
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card">
      <h2 className="card-title">
        {initialData ? "Edit Transaction" : "Add Income or Expense"}
      </h2>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="tx-type">Type</label>
          <select
            id="tx-type"
            className="form-control"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="tx-title">Title</label>
          <input
            id="tx-title"
            type="text"
            className="form-control"
            placeholder="e.g., Groceries or Salary"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="tx-amount">Amount</label>
          <input
            id="tx-amount"
            type="number"
            step="0.01"
            min="0.01"
            className="form-control"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="tx-category">Category</label>
          <select
            id="tx-category"
            className="form-control"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            {filteredCategories.length === 0 && (
              <option value="">No categories available</option>
            )}
            {filteredCategories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="tx-date">Date</label>
          <input
            id="tx-date"
            type="date"
            className="form-control"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="tx-notes">Notes (Optional)</label>
          <input
            id="tx-notes"
            type="text"
            className="form-control"
            placeholder="Short note..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? "Saving..."
            : initialData
            ? "Update Transaction"
            : "Add Transaction"}
        </button>
        {initialData && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default TransactionForm;
