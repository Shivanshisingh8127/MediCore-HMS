import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import dashboardService from "../../services/dashboardService";
import Loading from "../../components/Loading";
import ErrorMessage from "../../components/ErrorMessage";
import EmptyState from "../../components/EmptyState";
import { extractErrorMessage } from "../../utils/errorUtils";
import StatusBadge from "../shared/StatusBadge";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getAdmin()
      .then(setData)
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>Administrator Dashboard</h2>
          <p className="page-subtitle">Hospital operations, clinical staff, and revenue overview</p>
        </div>
        <div className="table-actions">
          <Link to="/doctors" className="btn-primary" style={{ textDecoration: "none" }}>Manage Doctors</Link>
          <Link to="/users" className="secondary" style={{ textDecoration: "none", padding: "0.5rem 0.95rem", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", color: "#0f172a", fontSize: "0.85rem", fontWeight: 500 }}>Manage Staff</Link>
        </div>
      </div>

      <ErrorMessage message={error} />

      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Patients</div>
              <div className="stat-value">{data.totalPatients}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Doctors</div>
              <div className="stat-value">{data.totalDoctors}</div>
              <div className="stat-meta">{data.totalDepartments} Departments</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Receptionists</div>
              <div className="stat-value">{data.totalReceptionists}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Appointments</div>
              <div className="stat-value">{data.totalAppointments}</div>
              <div className="stat-meta">{data.pendingAppointments} Pending · {data.confirmedAppointments} Confirmed</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Collected Revenue</div>
              <div className="stat-value">${Number(data.totalRevenue || 0).toLocaleString()}</div>
              <div className="stat-meta">{data.pendingBillsCount} Pending Bills</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Outstanding Balance</div>
              <div className="stat-value">${Number(data.pendingRevenue || 0).toLocaleString()}</div>
            </div>
          </div>

          <div className="card">
            <div className="section-header" style={{ marginBottom: "0.75rem" }}>
              <h3 style={{ margin: 0 }}>Recent Appointments</h3>
              <Link to="/appointments" style={{ fontSize: "0.85rem", color: "var(--primary)", fontWeight: 600, textDecoration: "none" }}>
                View all →
              </Link>
            </div>
            {data.recentAppointments.length === 0 ? (
              <EmptyState title="No appointments yet" description="Booked appointments will appear here." />
            ) : (
              <div className="table-responsive">
                <table>
                  <thead>
                    <tr><th>Patient</th><th>Doctor</th><th>Department / Spec</th><th>Date &amp; Time</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {data.recentAppointments.map((a) => (
                      <tr key={a.id}>
                        <td>{a.patientName}</td>
                        <td>{a.doctorName}</td>
                        <td>{a.doctorSpecialization}</td>
                        <td>{new Date(a.appointmentDateTime).toLocaleString()}</td>
                        <td><StatusBadge status={a.status} /></td>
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
