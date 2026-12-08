import React, { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROLE_HOME = {
  ADMIN: "/admin/dashboard",
  DOCTOR: "/doctor/dashboard",
  PATIENT: "/patient/dashboard",
  RECEPTIONIST: "/receptionist/dashboard",
};

const NAV_BY_ROLE = {
  ADMIN: [
    { to: "/admin/dashboard", label: "Dashboard" },
    { to: "/patients", label: "Patients" },
    { to: "/doctors", label: "Doctors" },
    { to: "/departments", label: "Departments" },
    { to: "/appointments", label: "Appointments" },
    { to: "/billing", label: "Billing & Invoices" },
    { to: "/users", label: "Staff & Users" },
  ],
  DOCTOR: [
    { to: "/doctor/dashboard", label: "Dashboard" },
    { to: "/appointments", label: "Appointments" },
    { to: "/patients", label: "Patients" },
    { to: "/medical-records", label: "Medical Records" },
    { to: "/prescriptions", label: "Prescriptions" },
    { to: "/doctors", label: "Directory" },
  ],
  PATIENT: [
    { to: "/patient/dashboard", label: "Dashboard" },
    { to: "/doctors", label: "Find Doctors" },
    { to: "/appointments", label: "Appointments" },
    { to: "/medical-records", label: "Medical Records" },
    { to: "/prescriptions", label: "Prescriptions" },
    { to: "/billing", label: "Billing" },
  ],
  RECEPTIONIST: [
    { to: "/receptionist/dashboard", label: "Dashboard" },
    { to: "/patients", label: "Patients" },
    { to: "/doctors", label: "Doctors" },
    { to: "/appointments", label: "Appointments" },
    { to: "/billing", label: "Billing" },
  ],
};

export default function Navbar({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  if (!user) return null;

  const links = NAV_BY_ROLE[user.role] || [];
  const initials = (user.fullName || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <Link to={ROLE_HOME[user.role] || "/"} onClick={() => setSidebarOpen(false)}>
            <span className="brand-mark">+</span>
            <span>
              <strong>MediCore</strong>
              <small>Hospital Platform</small>
            </span>
          </Link>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Workspace</div>
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            >
              {item.label}
            </NavLink>
          ))}

          <div className="sidebar-section-label" style={{ marginTop: "1rem" }}>Account</div>
          <NavLink
            to="/profile"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            My Profile
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">{user.fullName}</div>
              <div className="user-role">{user.role}</div>
            </div>
          </div>
          <button type="button" className="btn-logout" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
          >
            ☰
          </button>
          <div className="topbar-title">MediCore Clinical &amp; Operations Portal</div>
          <div className="topbar-right">
            <span className="role-pill">{user.role}</span>
            <Link to="/profile" className="topbar-profile-link">{user.fullName}</Link>
          </div>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
