import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import doctorService from "../services/doctorService";
import departmentService from "../services/departmentService";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import SuccessMessage from "../components/SuccessMessage";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import ConfirmModal from "../components/ConfirmModal";
import StatusBadge from "./shared/StatusBadge";
import { extractErrorMessage } from "../utils/errorUtils";

const emptyForm = {
  fullName: "", email: "", password: "", phoneNumber: "",
  specialization: "", qualification: "", yearsOfExperience: "",
  consultationFee: "", availability: "", departmentId: "",
};

export default function Doctors() {
  const { user } = useAuth();
  const [pageData, setPageData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [page, setPage] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const load = useCallback(async (targetPage = page, term = search, dept = departmentId) => {
    setLoading(true);
    try {
      const params = { page: targetPage, size: 10 };
      if (term.trim()) params.search = term.trim();
      if (dept) params.departmentId = Number(dept);
      const data = await doctorService.getPaged(params);
      setPageData(data);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, search, departmentId]);

  useEffect(() => {
    departmentService.getAll(true).then(setDepartments).catch(() => {});
  }, []);

  useEffect(() => { load(page, search, departmentId); }, [page, departmentId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    load(0, search, departmentId);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    try {
      const payload = {
        ...form,
        yearsOfExperience: Number(form.yearsOfExperience),
        consultationFee: form.consultationFee ? Number(form.consultationFee) : null,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
      };
      await doctorService.create(payload);
      setSuccess("Doctor added successfully");
      setForm(emptyForm);
      setShowForm(false);
      setPage(0);
      load(0, search, departmentId);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDeactivateConfirm = async () => {
    if (!deactivateTarget) return;
    try {
      await doctorService.deactivate(deactivateTarget.id);
      setSuccess("Doctor deactivated");
      setDeactivateTarget(null);
      load(page, search, departmentId);
    } catch (e) {
      setError(extractErrorMessage(e));
      setDeactivateTarget(null);
    }
  };

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h2>Doctors Directory</h2>
          <p className="page-subtitle">Browse clinical specialists, departments, and availability</p>
        </div>
        {user.role === "ADMIN" && (
          <button className="primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ Add Doctor"}
          </button>
        )}
      </div>

      <ErrorMessage message={error} />
      <SuccessMessage message={success} />

      {showForm && user.role === "ADMIN" && (
        <div className="card">
          <h3>New Doctor Account</h3>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-field"><label>Full Name</label><input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
              <div className="form-field"><label>Email</label><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-field"><label>Password</label><input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
              <div className="form-field"><label>Phone</label><input required value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} /></div>
              <div className="form-field">
                <label>Department</label>
                <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                  <option value="">Select department</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-field"><label>Specialization</label><input required value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
              <div className="form-field"><label>Qualification</label><input required value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} /></div>
              <div className="form-field"><label>Years of Experience</label><input type="number" min={1} required value={form.yearsOfExperience} onChange={(e) => setForm({ ...form, yearsOfExperience: e.target.value })} /></div>
              <div className="form-field"><label>Consultation Fee ($)</label><input type="number" step="0.01" min={0} value={form.consultationFee} onChange={(e) => setForm({ ...form, consultationFee: e.target.value })} /></div>
              <div className="form-field"><label>Availability</label><input placeholder="MON-FRI 09:00-17:00" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} /></div>
            </div>
            <div><button className="primary" type="submit">Create Doctor</button></div>
          </form>
        </div>
      )}

      <div className="card">
        <form className="filter-bar" onSubmit={handleSearch}>
          <input placeholder="Search by doctor name or specialization..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(0); }}>
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
          <button className="secondary" type="submit">Search</button>
        </form>

        {loading ? <Loading /> : pageData.content.length === 0 ? (
          <EmptyState title="No doctors found" />
        ) : (
          <>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr><th>Name</th><th>Department</th><th>Specialization</th><th>Experience</th><th>Availability</th><th>Fee</th><th>Status</th>{user.role === "ADMIN" && <th>Actions</th>}</tr>
                </thead>
                <tbody>
                  {pageData.content.map((d) => (
                    <tr key={d.id}>
                      <td><strong>{d.fullName}</strong><br /><small style={{ color: "var(--text-muted)" }}>{d.qualification}</small></td>
                      <td>{d.departmentName || "—"}</td>
                      <td>{d.specialization}</td>
                      <td>{d.yearsOfExperience} yrs</td>
                      <td>{d.availability || "—"}</td>
                      <td>{d.consultationFee != null ? `$${d.consultationFee}` : "—"}</td>
                      <td><StatusBadge status={d.active ? "ACTIVE" : "INACTIVE"} /></td>
                      {user.role === "ADMIN" && (
                        <td>{d.active && <button className="danger btn-sm" onClick={() => setDeactivateTarget(d)}>Deactivate</button>}</td>
                      )}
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
        open={Boolean(deactivateTarget)}
        title="Deactivate Doctor"
        message={`Deactivate ${deactivateTarget?.fullName}? They will no longer be able to accept appointments or sign in.`}
        confirmLabel="Deactivate"
        onConfirm={handleDeactivateConfirm}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
