import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to={user ? (user.role === "admin" ? "/admin" : "/dashboard") : "/login"} className="brand">
          BudgetTracker
        </NavLink>

        {user && (
          <nav className="nav-links" aria-label="Main navigation">
            {user.role === "admin" ? (
              <>
                <NavLink
                  to="/admin"
                  end
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  Admin Dashboard
                </NavLink>
                <NavLink
                  to="/admin/users"
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  Users
                </NavLink>
                <NavLink
                  to="/admin/categories"
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  Categories
                </NavLink>
                <NavLink
                  to="/settings"
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  Settings
                </NavLink>
              </>
            ) : (
              <>
                <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                  Dashboard
                </NavLink>
                <NavLink to="/transactions" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                  Transactions
                </NavLink>
                <NavLink to="/budgets" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                  Budgets
                </NavLink>
                <NavLink to="/reports" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                  Reports
                </NavLink>
                <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                  Settings
                </NavLink>
              </>
            )}
          </nav>
        )}

        <div className="nav-actions">
          <button
            type="button"
            onClick={toggleTheme}
            className="btn btn-secondary btn-sm"
            aria-label="Toggle light or dark mode"
          >
            {theme === "light" ? "Dark Mode" : "Light Mode"}
          </button>

          {user ? (
            <>
              <span className="user-pill">
                <span>{user.name}</span>
                <span className="badge badge-role">{user.role}</span>
              </span>
              <button type="button" onClick={handleLogout} className="btn btn-danger btn-sm">
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-secondary btn-sm">
                Login
              </NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
