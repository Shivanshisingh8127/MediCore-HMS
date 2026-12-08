import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import patientService from "../services/patientService";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import SuccessMessage from "../components/SuccessMessage";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import ConfirmModal from "../components/ConfirmModal";
import StatusBadge from "./shared/StatusBadge";
import { extractErrorMessage } from "../utils/errorUtils";

const emptyPatient = {
  fullName: "", email: "", password: "", phoneNumber: "",
  dateOfBirth: "", gender: "MALE", address: "", bloodGroup: "",
  emergencyContactName: "", emergencyContactPhone: "", allergies: "",
};

export default function Patients() {
  const { user } = useAuth();
  const [pageData, setPageData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyPatient);
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const load = useCallback(async (targetPage = page, term = search) => {
    setLoading(true);
    try {
      const params = { page: targetPage, size: 10 };
      if (term.trim()) params.search = term.trim();
      const data = await patientService.getPaged(params);
      setPageData(data);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(page, search); }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    load(0, search);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    try {
      await patientService.create(form);
      setSuccess("Patient registered successfully");
      setShowForm(false);
      setForm(emptyPatient);
      setPage(0);
      load(0, search);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDeactivateConfirm = async () => {
    if (!deactivateTarget) return;
    try {
      await patientService.deactivate(deactivateTarget.id);
      setSuccess("Patient deactivated");
      setDeactivateTarget(null);
      load(page, search);
    } catch (e) {
      setError(extractErrorMessage(e));
      setDeactivateTarget(null);
    }
  };

  const canRegister = user.role === "ADMIN" || user.role === "RECEPTIONIST";

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h2>Patients</h2>
          <p className="page-subtitle">Search, register, and manage patient profiles</p>
        </div>
        {canRegister && (
          <button className="primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ Register Patient"}
          </button>
        )}
      </div>

      <ErrorMessage message={error} />
      <SuccessMessage message={success} />

      {showForm && canRegister && (
        <div className="card">
          <h3>Register New Patient</h3>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-field"><label>Full Name</label><input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
              <div className="form-field"><label>Email</label><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-field"><label>Temporary Password</label><input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
              <div className="form-field"><label>Phone Number</label><input required value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} /></div>
              <div className="form-field"><label>Date of Birth</label><input type="date" required value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
              <div className="form-field">
                <label>Gender</label>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div className="form-field"><label>Address</label><input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div className="form-field"><label>Blood Group</label><input placeholder="e.g. O+" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} /></div>
              <div className="form-field"><label>Emergency Contact Name</label><input required value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} /></div>
              <div className="form-field"><label>Emergency Contact Phone</label><input required value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} /></div>
              <div className="form-field"><label>Allergies (optional)</label><input value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} /></div>
            </div>
            <div><button className="primary" type="submit">Register Patient</button></div>
          </form>
        </div>
      )}

      <div className="card">
        <form className="search-bar" onSubmit={handleSearch}>
          <input placeholder="Search by name, email, or phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="secondary" type="submit">Search</button>
        </form>

        {loading ? <Loading /> : pageData.content.length === 0 ? (
          <EmptyState title="No patients found" description="Try adjusting your search or register a new patient." />
        ) : (
          <>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Blood Group</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {pageData.content.map((p) => (
                    <tr key={p.id}>
                      <td>#{p.id}</td>
                      <td><strong>{p.fullName}</strong></td>
                      <td>{p.email}</td>
                      <td>{p.phoneNumber}</td>
                      <td>{p.bloodGroup || "—"}</td>
                      <td><StatusBadge status={p.active ? "ACTIVE" : "INACTIVE"} /></td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/patients/${p.id}`} style={{ color: "var(--primary)", fontWeight: 600, textDecoration: "none", fontSize: "0.84rem" }}>
                            View Profile
                          </Link>
                          {user.role === "ADMIN" && p.active && (
                            <button className="danger btn-sm" onClick={() => setDeactivateTarget(p)}>Deactivate</button>
                          )}
                        </div>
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
        open={Boolean(deactivateTarget)}
        title="Deactivate Patient"
        message={`Deactivate patient ${deactivateTarget?.fullName}? They will no longer be able to sign in.`}
        confirmLabel="Deactivate"
        onConfirm={handleDeactivateConfirm}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
