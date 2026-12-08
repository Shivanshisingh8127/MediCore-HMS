import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import billingService from "../services/billingService";
import patientService from "../services/patientService";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import SuccessMessage from "../components/SuccessMessage";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import StatusBadge from "./shared/StatusBadge";
import { extractErrorMessage } from "../utils/errorUtils";

const emptyItem = { chargeType: "CONSULTATION", description: "", amount: "" };

export default function Billing() {
  const { user } = useAuth();
  const isStaff = user.role === "ADMIN" || user.role === "RECEPTIONIST";

  const [bills, setBills] = useState([]);
  const [pageData, setPageData] = useState({ page: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const [patients, setPatients] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ patientId: "" });
  const [items, setItems] = useState([{ ...emptyItem }]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [payingBillId, setPayingBillId] = useState(null);
  const [paymentForm, setPaymentForm] = useState({ amount: "", method: "CASH", transactionReference: "" });

  const loadBills = useCallback(async (targetPage = page, st = statusFilter, term = search) => {
    setLoading(true);
    try {
      if (isStaff) {
        const params = { page: targetPage, size: 10 };
        if (st) params.status = st;
        if (term.trim()) params.search = term.trim();
        const res = await billingService.getPaged(params);
        setBills(res.content);
        setPageData({ page: res.page, totalPages: res.totalPages, totalElements: res.totalElements });
      } else {
        const pat = await patientService.getMyProfile();
        const data = await billingService.getByPatient(pat.id);
        setBills(data);
      }
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [isStaff, page, statusFilter, search]);

  useEffect(() => {
    loadBills(page, statusFilter, search);
  }, [page, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isStaff) {
      patientService.getAll().then(setPatients).catch(() => {});
    }
  }, [isStaff]);

  const updateItem = (idx, field, value) => {
    const next = [...items];
    next[idx] = { ...next[idx], [field]: value };
    setItems(next);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    try {
      await billingService.generateBill({
        patientId: Number(form.patientId),
        items: items.map((i) => ({ ...i, amount: Number(i.amount) })),
      });
      setSuccess("Invoice generated successfully");
      setShowForm(false);
      setForm({ patientId: "" });
      setItems([{ ...emptyItem }]);
      loadBills(0, statusFilter, search);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    if (!payingBillId) return;
    setError(""); setSuccess("");
    try {
      await billingService.recordPayment(payingBillId, {
        ...paymentForm,
        amount: Number(paymentForm.amount),
      });
      setSuccess("Payment recorded");
      setPayingBillId(null);
      setPaymentForm({ amount: "", method: "CASH", transactionReference: "" });
      loadBills(page, statusFilter, search);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h2>Billing &amp; Invoices</h2>
          <p className="page-subtitle">Itemized patient invoices, payments, and balances</p>
        </div>
        {isStaff && (
          <button className="primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ Generate Invoice"}
          </button>
        )}
      </div>

      <ErrorMessage message={error} />
      <SuccessMessage message={success} />

      {showForm && isStaff && (
        <div className="card">
          <h3>Generate New Invoice</h3>
          <form onSubmit={handleGenerate}>
            <div className="form-field">
              <label>Patient</label>
              <select required value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
                <option value="">Select a patient</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName} ({p.email})</option>
                ))}
              </select>
            </div>
            {items.map((item, idx) => (
              <div className="form-grid" key={idx}>
                <div className="form-field">
                  <label>Charge Type</label>
                  <select value={item.chargeType} onChange={(e) => updateItem(idx, "chargeType", e.target.value)}>
                    <option value="CONSULTATION">Consultation</option>
                    <option value="MEDICINE">Medicine</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Description</label>
                  <input required value={item.description} onChange={(e) => updateItem(idx, "description", e.target.value)} />
                </div>
                <div className="form-field">
                  <label>Amount ($)</label>
                  <input required type="number" step="0.01" min="0.01" value={item.amount} onChange={(e) => updateItem(idx, "amount", e.target.value)} />
                </div>
              </div>
            ))}
            <div className="table-actions">
              <button type="button" className="secondary" onClick={() => setItems([...items, { ...emptyItem }])}>
                + Add Line Item
              </button>
              <button className="primary" type="submit">Create Invoice</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {isStaff && (
          <form
            className="filter-bar"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(0);
              loadBills(0, statusFilter, search);
            }}
          >
            <input
              placeholder="Search by invoice # or patient name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <button className="secondary" type="submit">Filter</button>
          </form>
        )}

        {loading ? <Loading /> : bills.length === 0 ? (
          <EmptyState title="No invoices found" />
        ) : (
          <>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Invoice #</th><th>Patient</th><th>Total</th><th>Paid</th><th>Balance Due</th><th>Status</th>
                    {isStaff && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {bills.map((b) => (
                    <tr key={b.id}>
                      <td><strong>{b.invoiceNumber}</strong></td>
                      <td>{b.patientName}</td>
                      <td>${Number(b.totalAmount).toFixed(2)}</td>
                      <td>${Number(b.amountPaid).toFixed(2)}</td>
                      <td>${Number(b.balanceDue).toFixed(2)}</td>
                      <td><StatusBadge status={b.status} /></td>
                      {isStaff && (
                        <td>
                          {b.status !== "PAID" && b.status !== "CANCELLED" && (
                            <button
                              className="primary btn-sm"
                              onClick={() => {
                                setPayingBillId(b.id);
                                setPaymentForm({ amount: b.balanceDue, method: "CASH", transactionReference: "" });
                              }}
                            >
                              Record Payment
                            </button>
                          )}
                        </td>
                      )}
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

      {payingBillId && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-box modal-sm">
            <div className="modal-header">
              <h3>Record Payment</h3>
              <button type="button" className="icon-btn" onClick={() => setPayingBillId(null)}>×</button>
            </div>
            <form onSubmit={handlePay}>
              <div className="form-field">
                <label>Amount ($)</label>
                <input required type="number" step="0.01" min="0.01" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Payment Method</label>
                <select value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}>
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card</option>
                  <option value="ONLINE">Online</option>
                  <option value="INSURANCE">Insurance</option>
                </select>
              </div>
              <div className="form-field">
                <label>Transaction Reference</label>
                <input value={paymentForm.transactionReference} onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })} />
              </div>
              <div className="modal-actions">
                <button type="button" className="secondary" onClick={() => setPayingBillId(null)}>Cancel</button>
                <button type="submit" className="primary">Submit Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
