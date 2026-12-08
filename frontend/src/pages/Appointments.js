import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import appointmentService from "../services/appointmentService";
import patientService from "../services/patientService";
import doctorService from "../services/doctorService";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import SuccessMessage from "../components/SuccessMessage";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import ConfirmModal from "../components/ConfirmModal";
import StatusBadge from "./shared/StatusBadge";
import { extractErrorMessage } from "../utils/errorUtils";

export default function Appointments() {
  const { user } = useAuth();
  const isStaff = user.role === "ADMIN" || user.role === "RECEPTIONIST";

  const [appointments, setAppointments] = useState([]);
  const [pageData, setPageData] = useState({ page: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [myPatientId, setMyPatientId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ patientId: "", doctorId: "", appointmentDateTime: "", reason: "" });

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDateTime, setRescheduleDateTime] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAppointments = useCallback(async (targetPage = page, st = statusFilter, term = search) => {
    setLoading(true);
    try {
      if (isStaff) {
        const params = { page: targetPage, size: 10 };
        if (st) params.status = st;
        if (term.trim()) params.search = term.trim();
        const res = await appointmentService.getPaged(params);
        setAppointments(res.content);
        setPageData({ page: res.page, totalPages: res.totalPages, totalElements: res.totalElements });
      } else if (user.role === "DOCTOR") {
        const doc = await doctorService.getMyProfile();
        const list = await appointmentService.getByDoctor(doc.id);
        setAppointments(list);
      } else {
        const pat = await patientService.getMyProfile();
        setMyPatientId(pat.id);
        const list = await appointmentService.getByPatient(pat.id);
        setAppointments(list);
      }
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [isStaff, user.role, page, statusFilter, search]);

  useEffect(() => {
    loadAppointments(page, statusFilter, search);
  }, [page, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (user.role !== "DOCTOR") {
      doctorService.getAll().then((list) => setDoctors(list.filter((d) => d.active))).catch(() => {});
    }
    if (isStaff) {
      patientService.getAll().then((list) => setPatients(list.filter((p) => p.active))).catch(() => {});
    }
  }, [user.role, isStaff]);

  const handleBook = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    try {
      const payload = {
        patientId: user.role === "PATIENT" ? myPatientId : Number(form.patientId),
        doctorId: Number(form.doctorId),
        appointmentDateTime: form.appointmentDateTime,
        reason: form.reason,
      };
      await appointmentService.book(payload);
      setSuccess("Appointment booked successfully");
      setShowForm(false);
      setForm({ patientId: "", doctorId: "", appointmentDateTime: "", reason: "" });
      loadAppointments(0, statusFilter, search);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setError(""); setSuccess("");
    try {
      await appointmentService.reschedule(rescheduleTarget.id, { appointmentDateTime: rescheduleDateTime });
      setSuccess("Appointment rescheduled");
      setRescheduleTarget(null);
      setRescheduleDateTime("");
      loadAppointments(page, statusFilter, search);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    setError(""); setSuccess("");
    try {
      await appointmentService.cancel(cancelTarget.id);
      setSuccess("Appointment cancelled");
      setCancelTarget(null);
      loadAppointments(page, statusFilter, search);
    } catch (e) {
      setError(extractErrorMessage(e));
      setCancelTarget(null);
    }
  };

  const handleStatusChange = async (id, status) => {
    setError(""); setSuccess("");
    try {
      await appointmentService.updateStatus(id, { status });
      setSuccess(`Appointment marked as ${status}`);
      loadAppointments(page, statusFilter, search);
    } catch (e) {
      setError(extractErrorMessage(e));
    }
  };

  const selectedDoctor = doctors.find((d) => String(d.id) === String(form.doctorId));
  const filteredRows = isStaff
    ? appointments
    : appointments.filter((a) => {
        const matchesStatus = !statusFilter || a.status === statusFilter;
        const q = search.trim().toLowerCase();
        const matchesSearch = !q
          || a.patientName?.toLowerCase().includes(q)
          || a.doctorName?.toLowerCase().includes(q)
          || a.reason?.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      });

  const canBook = user.role !== "DOCTOR";

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h2>Appointments</h2>
          <p className="page-subtitle">Schedule, confirm, reschedule, and track patient visits</p>
        </div>
        {canBook && (
          <button className="primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ Book Appointment"}
          </button>
        )}
      </div>

      <ErrorMessage message={error} />
      <SuccessMessage message={success} />

      {showForm && (
        <div className="card">
          <h3>Schedule New Appointment</h3>
          <form onSubmit={handleBook}>
            <div className="form-grid">
              {user.role !== "PATIENT" && (
                <div className="form-field">
                  <label>Patient</label>
                  <select required value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
                    <option value="">Select a patient</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-field">
                <label>Doctor</label>
                <select required value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                  <option value="">Select a doctor</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} — {d.specialization}
                    </option>
                  ))}
                </select>
                {selectedDoctor?.availability && (
                  <small style={{ color: "var(--primary)" }}>
                    Availability: {selectedDoctor.availability}
                  </small>
                )}
              </div>
              <div className="form-field">
                <label>Date &amp; Time</label>
                <input
                  required
                  type="datetime-local"
                  value={form.appointmentDateTime}
                  onChange={(e) => setForm({ ...form, appointmentDateTime: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Reason for Visit</label>
                <input
                  required
                  placeholder="e.g. Annual checkup, follow-up"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </div>
            </div>
            <div><button className="primary" type="submit">Confirm Booking</button></div>
          </form>
        </div>
      )}

      <div className="card">
        <form
          className="filter-bar"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            loadAppointments(0, statusFilter, search);
          }}
        >
          <input
            placeholder="Search by patient, doctor, or reason..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          {isStaff && <button className="secondary" type="submit">Filter</button>}
        </form>

        {loading ? <Loading /> : filteredRows.length === 0 ? (
          <EmptyState title="No appointments found" description="Booked appointments will appear here." />
        ) : (
          <>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Patient</th><th>Doctor</th><th>Date &amp; Time</th><th>Reason</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.patientName}</strong></td>
                      <td>{a.doctorName}<br /><small style={{ color: "var(--text-muted)" }}>{a.doctorSpecialization}</small></td>
                      <td>{new Date(a.appointmentDateTime).toLocaleString()}</td>
                      <td>{a.reason}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td>
                        <div className="table-actions">
                          {user.role === "DOCTOR" && a.status !== "CANCELLED" && a.status !== "COMPLETED" && (
                            <select
                              style={{ width: "auto" }}
                              defaultValue=""
                              onChange={(e) => e.target.value && handleStatusChange(a.id, e.target.value)}
                            >
                              <option value="" disabled>Update status</option>
                              <option value="CONFIRMED">Confirm</option>
                              <option value="COMPLETED">Complete</option>
                              <option value="CANCELLED">Cancel</option>
                            </select>
                          )}
                          {isStaff && a.status === "PENDING" && (
                            <button className="primary btn-sm" onClick={() => handleStatusChange(a.id, "CONFIRMED")}>
                              Check In / Confirm
                            </button>
                          )}
                          {(user.role === "PATIENT" || isStaff) &&
                            a.status !== "CANCELLED" && a.status !== "COMPLETED" && (
                              <>
                                <button
                                  className="secondary btn-sm"
                                  onClick={() => {
                                    setRescheduleTarget(a);
                                    setRescheduleDateTime(a.appointmentDateTime.slice(0, 16));
                                  }}
                                >
                                  Reschedule
                                </button>
                                <button className="danger btn-sm" onClick={() => setCancelTarget(a)}>
                                  Cancel
                                </button>
                              </>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {isStaff && (
              <Pagination
                page={pageData.page}
                totalPages={pageData.totalPages}
                totalElements={pageData.totalElements}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>

      {rescheduleTarget && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-box modal-sm">
            <div className="modal-header">
              <h3>Reschedule Appointment</h3>
              <button type="button" className="icon-btn" onClick={() => setRescheduleTarget(null)}>×</button>
            </div>
            <form onSubmit={handleReschedule}>
              <p className="modal-body-text" style={{ marginBottom: "0.25rem" }}>
                With <strong>{rescheduleTarget.doctorName}</strong>
              </p>
              <div className="form-field">
                <label>New Date &amp; Time</label>
                <input
                  type="datetime-local"
                  required
                  value={rescheduleDateTime}
                  onChange={(e) => setRescheduleDateTime(e.target.value)}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="secondary" onClick={() => setRescheduleTarget(null)}>Close</button>
                <button type="submit" className="primary">Save New Time</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        message={`Cancel the appointment on ${cancelTarget ? new Date(cancelTarget.appointmentDateTime).toLocaleString() : ""}?`}
        confirmLabel="Yes, Cancel"
        onConfirm={handleCancelConfirm}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
