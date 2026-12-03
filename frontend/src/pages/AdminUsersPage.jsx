import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  deleteUser,
  getAllUsers,
  updateUserRole,
  updateUserStatus,
} from "../services/adminService";
import { formatDate } from "../utils/format";

function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllUsers({ search, role: roleFilter });
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [search, roleFilter]);

  const handleToggleStatus = async (targetUser) => {
    setError("");
    setFeedback("");
    try {
      const res = await updateUserStatus(targetUser._id, !targetUser.isActive);
      setFeedback(res.message);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleRole = async (targetUser) => {
    const nextRole = targetUser.role === "admin" ? "user" : "admin";
    if (!window.confirm(`Change ${targetUser.name}'s role to '${nextRole}'?`)) return;
    setError("");
    setFeedback("");
    try {
      const res = await updateUserRole(targetUser._id, nextRole);
      setFeedback(res.message);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (targetUser) => {
    if (
      !window.confirm(
        `Delete ${targetUser.name} (${targetUser.email}) and all of their transactions and budgets?`
      )
    ) {
      return;
    }
    setError("");
    setFeedback("");
    try {
      const res = await deleteUser(targetUser._id);
      setFeedback(res.message);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1>Manage Users</h1>
          <p className="page-subtitle">
            View registered accounts, activate/deactivate access, or update roles.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <section className="card">
        <div className="filter-bar">
          <div className="form-group">
            <label htmlFor="user-search">Search Users</label>
            <input
              id="user-search"
              type="text"
              className="form-control"
              placeholder="Name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="user-role-filter">Role</label>
            <select
              id="user-role-filter"
              className="form-control"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">All Roles</option>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setSearch("");
              setRoleFilter("");
            }}
          >
            Reset
          </button>
        </div>

        {loading ? (
          <p className="empty-state">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="empty-state">No matching users found.</p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Transactions</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u._id === currentAdmin?._id;
                  return (
                    <tr key={u._id}>
                      <td>
                        {u.name} {isSelf && <span className="page-subtitle">(You)</span>}
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span className="badge badge-role">{u.role}</span>
                      </td>
                      <td>
                        <span className={`badge ${u.isActive ? "badge-income" : "badge-expense"}`}>
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>{u.transactionCount}</td>
                      <td>{formatDate(u.createdAt)}</td>
                      <td>
                        <div className="form-actions" style={{ marginTop: 0 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isSelf}
                            onClick={() => handleToggleStatus(u)}
                          >
                            {u.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isSelf}
                            onClick={() => handleToggleRole(u)}
                          >
                            {u.role === "admin" ? "Make User" : "Make Admin"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isSelf}
                            onClick={() => handleDelete(u)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminUsersPage;
