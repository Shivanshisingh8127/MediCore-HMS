import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import dashboardService from "../../services/dashboardService";
import Loading from "../../components/Loading";
import ErrorMessage from "../../components/ErrorMessage";
import EmptyState from "../../components/EmptyState";
import { extractErrorMessage } from "../../utils/errorUtils";
import StatusBadge from "../shared/StatusBadge";

export default function DoctorDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getDoctor()
      .then(setData)
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>Doctor Dashboard</h2>
          <p className="page-subtitle">Your schedule, assigned patients, and clinical notes</p>
        </div>
        <div className="table-actions">
          <Link to="/appointments" className="btn-primary" style={{ textDecoration: "none" }}>Manage Appointments</Link>
          <Link to="/profile" className="secondary" style={{ textDecoration: "none", padding: "0.5rem 0.95rem", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", color: "#0f172a", fontSize: "0.85rem", fontWeight: 500 }}>Update Availability</Link>
        </div>
      </div>

      <ErrorMessage message={error} />

      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Today&apos;s Appointments</div>
              <div className="stat-value">{data.todaysAppointments.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Upcoming</div>
              <div className="stat-value">{data.upcomingAppointments.length}</div>
              <div className="stat-meta">{data.pendingAppointments} Pending Confirmation</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Assigned Patients</div>
              <div className="stat-value">{data.assignedPatientCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Completed Visits</div>
              <div className="stat-value">{data.completedAppointments}</div>
              <div className="stat-meta">{data.totalAppointments} Total</div>
            </div>
          </div>

          <div className="card">
            <h3>Today&apos;s Appointments</h3>
            {data.todaysAppointments.length === 0 ? (
              <EmptyState title="No appointments scheduled for today" />
            ) : (
              <div className="table-responsive">
                <table>
                  <thead><tr><th>Patient</th><th>Time</th><th>Reason</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.todaysAppointments.map((a) => (
                      <tr key={a.id}>
                        <td>{a.patientName}</td>
                        <td>{new Date(a.appointmentDateTime).toLocaleTimeString()}</td>
                        <td>{a.reason}</td>
                        <td><StatusBadge status={a.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h3>Recent Medical Records</h3>
            {data.recentMedicalRecords.length === 0 ? (
              <EmptyState title="No medical records authored yet" />
            ) : (
              <div className="table-responsive">
                <table>
                  <thead><tr><th>Patient</th><th>Diagnosis</th><th>Date</th></tr></thead>
                  <tbody>
                    {data.recentMedicalRecords.map((r) => (
                      <tr key={r.id}>
                        <td>{r.patientName}</td>
                        <td>{r.diagnosis}</td>
                        <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
