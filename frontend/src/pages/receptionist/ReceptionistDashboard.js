import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import dashboardService from "../../services/dashboardService";
import Loading from "../../components/Loading";
import ErrorMessage from "../../components/ErrorMessage";
import EmptyState from "../../components/EmptyState";
import { extractErrorMessage } from "../../utils/errorUtils";
import StatusBadge from "../shared/StatusBadge";

export default function ReceptionistDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getReceptionist()
      .then(setData)
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>Reception Desk</h2>
          <p className="page-subtitle">Patient check-ins, scheduling, and front-desk billing</p>
        </div>
        <div className="table-actions">
          <Link to="/patients" className="btn-primary" style={{ textDecoration: "none" }}>Register / Find Patient</Link>
          <Link to="/appointments" className="secondary" style={{ textDecoration: "none", padding: "0.5rem 0.95rem", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", color: "#0f172a", fontSize: "0.85rem", fontWeight: 500 }}>Schedule Appointment</Link>
        </div>
      </div>

      <ErrorMessage message={error} />

      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Patients</div>
              <div className="stat-value">{data.totalPatients}</div>
              <div className="stat-meta">{data.totalPatientsRegisteredToday} Registered Today</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Today&apos;s Appointments</div>
              <div className="stat-value">{data.todaysAppointments.length}</div>
              <div className="stat-meta">{data.pendingAppointmentsCount} Pending Overall</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Active Doctors</div>
              <div className="stat-value">{data.activeDoctorsCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Pending Bills</div>
              <div className="stat-value">{data.pendingBillsCount}</div>
            </div>
          </div>

          <div className="card">
            <h3>Today&apos;s Appointments</h3>
            {data.todaysAppointments.length === 0 ? (
              <EmptyState title="No appointments scheduled for today" />
            ) : (
              <div className="table-responsive">
                <table>
                  <thead><tr><th>Patient</th><th>Doctor</th><th>Time</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.todaysAppointments.map((a) => (
                      <tr key={a.id}>
                        <td>{a.patientName}</td>
                        <td>{a.doctorName}</td>
                        <td>{new Date(a.appointmentDateTime).toLocaleTimeString()}</td>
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
