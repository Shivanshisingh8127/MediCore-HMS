import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import departmentService from "../services/departmentService";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import SuccessMessage from "../components/SuccessMessage";
import EmptyState from "../components/EmptyState";
import StatusBadge from "./shared/StatusBadge";
import { extractErrorMessage } from "../utils/errorUtils";

export default function Departments() {
  const { user } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await departmentService.getAll(false);
      setDepartments(data);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: "", description: "" });
    setShowForm(true);
  };

  const openEdit = (d) => {
    setEditingId(d.id);
    setForm({ name: d.name, description: d.description || "" });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    try {
      if (editingId) {
        await departmentService.update(editingId, form);
        setSuccess("Department updated");
      } else {
        await departmentService.create(form);
        setSuccess("Department created");
      }
      setShowForm(false);
      setForm({ name: "", description: "" });
      setEditingId(null);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleToggle = async (d) => {
    setError(""); setSuccess("");
    try {
      await departmentService.toggleStatus(d.id, !d.active);
      setSuccess(`Department ${d.active ? "deactivated" : "activated"}`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h2>Departments</h2>
          <p className="page-subtitle">Hospital clinical departments and specialties</p>
        </div>
        {user.role === "ADMIN" && (
          <button className="primary" onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Cancel" : "+ Add Department"}
          </button>
        )}
      </div>

      <ErrorMessage message={error} />
      <SuccessMessage message={success} />

      {showForm && user.role === "ADMIN" && (
        <div className="card">
          <h3>{editingId ? "Edit Department" : "New Department"}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Department Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Description</label>
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <button className="primary" type="submit">{editingId ? "Save Changes" : "Create Department"}</button>
            </div>
          </form>
        </div>
      )}

      {loading ? <Loading /> : (
        <div className="card">
          {departments.length === 0 ? (
            <EmptyState title="No departments found" />
          ) : (
            <div className="table-responsive">
              <table>
                <thead>
                  <tr><th>Name</th><th>Description</th><th>Status</th>{user.role === "ADMIN" && <th>Actions</th>}</tr>
                </thead>
                <tbody>
                  {departments.map((d) => (
                    <tr key={d.id}>
                      <td><strong>{d.name}</strong></td>
                      <td>{d.description || "—"}</td>
                      <td><StatusBadge status={d.active ? "ACTIVE" : "INACTIVE"} /></td>
                      {user.role === "ADMIN" && (
                        <td>
                          <div className="table-actions">
                            <button className="secondary btn-sm" onClick={() => openEdit(d)}>Edit</button>
                            <button
                              className={d.active ? "danger btn-sm" : "primary btn-sm"}
                              onClick={() => handleToggle(d)}
                            >
                              {d.active ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
