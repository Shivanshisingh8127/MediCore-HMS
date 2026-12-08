import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import dashboardService from "../../services/dashboardService";
import Loading from "../../components/Loading";
import ErrorMessage from "../../components/ErrorMessage";
import EmptyState from "../../components/EmptyState";
import { extractErrorMessage } from "../../utils/errorUtils";
import StatusBadge from "../shared/StatusBadge";

export default function PatientDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getPatient()
      .then(setData)
      .catch((e) => setError(extractErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  const outstandingBalance = data
    ? data.bills.reduce((sum, b) => sum + Number(b.balanceDue || 0), 0)
    : 0;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>Patient Portal</h2>
          <p className="page-subtitle">Your appointments, clinical records, prescriptions, and billing</p>
        </div>
        <div className="table-actions">
          <Link to="/appointments" className="btn-primary" style={{ textDecoration: "none" }}>+ Book Appointment</Link>
          <Link to="/doctors" className="secondary" style={{ textDecoration: "none", padding: "0.5rem 0.95rem", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", color: "#0f172a", fontSize: "0.85rem", fontWeight: 500 }}>Browse Doctors</Link>
        </div>
      </div>

      <ErrorMessage message={error} />

      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Upcoming Visits</div>
              <div className="stat-value">{data.upcomingAppointments.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Medical Records</div>
              <div className="stat-value">{data.medicalRecords.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Prescriptions</div>
              <div className="stat-value">{data.prescriptions.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Balance Due</div>
              <div className="stat-value">${outstandingBalance.toFixed(2)}</div>
            </div>
          </div>

          <div className="card">
            <h3>Upcoming Appointments</h3>
            {data.upcomingAppointments.length === 0 ? (
              <EmptyState title="No upcoming appointments" description="Book an appointment with an available doctor." />
            ) : (
              <div className="table-responsive">
                <table>
                  <thead><tr><th>Doctor</th><th>Date/Time</th><th>Reason</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.upcomingAppointments.map((a) => (
                      <tr key={a.id}>
                        <td>{a.doctorName} ({a.doctorSpecialization})</td>
                        <td>{new Date(a.appointmentDateTime).toLocaleString()}</td>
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
            <h3>Recent Prescriptions</h3>
            {data.prescriptions.length === 0 ? (
              <EmptyState title="No prescriptions on file" />
            ) : (
              <div className="table-responsive">
                <table>
                  <thead><tr><th>Doctor</th><th>Medicines</th><th>Date</th></tr></thead>
                  <tbody>
                    {data.prescriptions.slice(0, 5).map((p) => (
                      <tr key={p.id}>
                        <td>{p.doctorName}</td>
                        <td>{p.medicines.map((m) => m.name).join(", ")}</td>
                        <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h3>Recent Bills</h3>
            {data.bills.length === 0 ? (
              <EmptyState title="No bills yet" />
            ) : (
              <div className="table-responsive">
                <table>
                  <thead><tr><th>Invoice</th><th>Total</th><th>Balance Due</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.bills.slice(0, 5).map((b) => (
                      <tr key={b.id}>
                        <td>{b.invoiceNumber}</td>
                        <td>${Number(b.totalAmount).toFixed(2)}</td>
                        <td>${Number(b.balanceDue).toFixed(2)}</td>
                        <td><StatusBadge status={b.status} /></td>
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
