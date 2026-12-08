import React, { useEffect, useState, useCallback } from "react";
import userService from "../services/userService";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import SuccessMessage from "../components/SuccessMessage";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import ConfirmModal from "../components/ConfirmModal";
import StatusBadge from "./shared/StatusBadge";
import { extractErrorMessage } from "../utils/errorUtils";

export default function Users() {
  const [pageData, setPageData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [form, setForm] = useState({
    fullName: "", email: "", password: "", phoneNumber: "", role: "RECEPTIONIST",
  });

  const load = useCallback(async (targetPage = page) => {
    setLoading(true);
    try {
      const params = { page: targetPage, size: 10 };
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.role = roleFilter;
      const data = await userService.getUsers(params);
      setPageData(data);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => { load(page); }, [load, page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    load(0);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    try {
      await userService.createStaff(form);
      setSuccess(`${form.role} account created`);
      setShowForm(false);
      setForm({ fullName: "", email: "", password: "", phoneNumber: "", role: "RECEPTIONIST" });
      load(0);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleToggleConfirm = async () => {
    if (!confirmTarget) return;
    setError(""); setSuccess("");
    try {
      await userService.toggleStatus(confirmTarget.id, !confirmTarget.enabled);
      setSuccess(`Account ${confirmTarget.enabled ? "disabled" : "enabled"}`);
      setConfirmTarget(null);
      load(page);
    } catch (err) {
      setError(extractErrorMessage(err));
      setConfirmTarget(null);
    }
  };

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h2>Staff &amp; User Accounts</h2>
          <p className="page-subtitle">Manage system users, receptionists, and account access</p>
        </div>
        <button className="primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancel" : "+ Create Staff Account"}
        </button>
      </div>

      <ErrorMessage message={error} />
      <SuccessMessage message={success} />

      {showForm && (
        <div className="card">
          <h3>Create Staff Account</h3>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-field">
                <label>Full Name</label>
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Email</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Password (min 8 chars)</label>
                <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Phone Number</label>
                <input required value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Role</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="RECEPTIONIST">Receptionist</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>
            </div>
            <div>
              <button className="primary" type="submit">Create Account</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <form className="filter-bar" onSubmit={handleSearch}>
          <input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(0); }}>
            <option value="">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="DOCTOR">Doctor</option>
            <option value="RECEPTIONIST">Receptionist</option>
            <option value="PATIENT">Patient</option>
          </select>
          <button className="secondary" type="submit">Filter</button>
        </form>

        {loading ? <Loading /> : pageData.content.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {pageData.content.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.fullName}</strong></td>
                      <td>{u.email}</td>
                      <td>{u.phoneNumber}</td>
                      <td>{u.role}</td>
                      <td><StatusBadge status={u.enabled ? "ACTIVE" : "INACTIVE"} /></td>
                      <td>
                        <button
                          className={u.enabled ? "danger btn-sm" : "primary btn-sm"}
                          onClick={() => setConfirmTarget(u)}
                        >
                          {u.enabled ? "Disable" : "Enable"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={pageData.page}
              totalPages={pageData.totalPages}
              totalElements={pageData.totalElements}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title={confirmTarget?.enabled ? "Disable User Account" : "Enable User Account"}
        message={`Are you sure you want to ${confirmTarget?.enabled ? "disable" : "enable"} access for ${confirmTarget?.fullName}?`}
        confirmLabel={confirmTarget?.enabled ? "Disable" : "Enable"}
        confirmVariant={confirmTarget?.enabled ? "danger" : "primary"}
        onConfirm={handleToggleConfirm}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
