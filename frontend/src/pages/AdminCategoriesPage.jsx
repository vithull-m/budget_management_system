import { useEffect, useState } from "react";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "../services/adminService";
import { getCategories } from "../services/transactionService";

function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [typeFilter, setTypeFilter] = useState("");

  // Form state
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [type, setType] = useState("expense");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadCategories = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getCategories(typeFilter);
      setCategories(data.categories);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, [typeFilter]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setType("expense");
    setDescription("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFeedback("");

    if (!name.trim()) {
      setError("Category name is required.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        type,
        description: description.trim(),
      };

      if (editingId) {
        const res = await updateCategory(editingId, payload);
        setFeedback(res.message);
      } else {
        const res = await createCategory(payload);
        setFeedback(res.message);
      }

      resetForm();
      await loadCategories();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (cat) => {
    setEditingId(cat._id);
    setName(cat.name);
    setType(cat.type);
    setDescription(cat.description || "");
    setError("");
    setFeedback("");
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category '${cat.name}'?`)) return;
    setError("");
    setFeedback("");
    try {
      const res = await deleteCategory(cat._id);
      if (editingId === cat._id) resetForm();
      setFeedback(res.message);
      await loadCategories();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1>Manage Categories</h1>
          <p className="page-subtitle">
            Add, edit, and delete expense and income categories available to users.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <form onSubmit={handleSubmit} className="card">
        <h2 className="card-title">{editingId ? "Edit Category" : "Add New Category"}</h2>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="cat-name">Category Name</label>
            <input
              id="cat-name"
              type="text"
              className="form-control"
              placeholder="e.g., Subscriptions"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="cat-type">Type</label>
            <select
              id="cat-type"
              className="form-control"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="cat-desc">Description (Optional)</label>
            <input
              id="cat-desc"
              type="text"
              className="form-control"
              placeholder="Short description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Saving..." : editingId ? "Update Category" : "Add Category"}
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
            gap: "0.75rem",
            marginBottom: "1rem",
          }}
        >
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            All Categories ({categories.length})
          </h2>

          <select
            aria-label="Filter categories by type"
            className="form-control"
            style={{ width: "auto" }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All Types</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>

        {loading ? (
          <p className="empty-state">Loading categories...</p>
        ) : categories.length === 0 ? (
          <p className="empty-state">No categories found.</p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat._id}>
                    <td>{cat.name}</td>
                    <td>
                      <span className={`badge badge-${cat.type}`}>{cat.type}</span>
                    </td>
                    <td>{cat.description || "-"}</td>
                    <td>
                      <div className="form-actions" style={{ marginTop: 0 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startEdit(cat)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(cat)}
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

export default AdminCategoriesPage;
