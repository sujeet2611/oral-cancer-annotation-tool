import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { getAllReports, fetchReportsFromApi, saveReport, deleteReport } from "../utils/reportStorage";
import { getAllPatients, fetchPatientsFromApi } from "../utils/patientStorage";
import { fetchDoctors } from "../utils/doctorStorage";
import { FaFileMedicalAlt, FaSearch, FaPlus, FaTimes, FaEdit, FaTrash, FaFilter } from "react-icons/fa";

const REPORT_TYPES = ["Pathology", "Radiology", "Histopathology", "Biopsy", "AI Screening", "Clinical Summary"];

const EMPTY_FORM = {
  patientId: "",
  type: REPORT_TYPES[0],
  author: "",
  summary: ""
};

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusMsg, setStatusMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setReports(getAllReports());
    setPatients(getAllPatients());
    fetchReportsFromApi().then((data) => {
      if (Array.isArray(data)) setReports(data);
    });
    fetchPatientsFromApi().then((data) => {
      if (Array.isArray(data)) setPatients(data);
    });
    fetchDoctors().then((list) => setDoctors(list));
  }, []);

  const patientNameById = (id) => patients.find((p) => p.id === id)?.name || id;

  const openNewModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, patientId: patients[0]?.id || "" });
    setIsModalOpen(true);
  };

  const openEditModal = (r) => {
    setEditingId(r.id);
    setForm({
      patientId: r.patientId || "",
      type: r.type || REPORT_TYPES[0],
      author: r.author || "",
      summary: r.summary || ""
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.patientId || !form.type) return;

    setSaving(true);
    const reportId = editingId || "R-" + Date.now().toString(36).toUpperCase();
    const payload = { id: reportId, ...form, createdAt: Date.now() };

    const saved = await saveReport(payload);
    setReports((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev];
    });

    setSaving(false);
    setStatusMsg(editingId ? "Report updated." : "Report saved.");
    setTimeout(() => setStatusMsg(""), 3000);
    closeModal();
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this report?")) return;
    await deleteReport(id);
    setReports((prev) => prev.filter((r) => r.id !== id));
  };

  const filtered = reports.filter((r) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      r.id?.toLowerCase().includes(term) ||
      r.author?.toLowerCase().includes(term) ||
      r.summary?.toLowerCase().includes(term) ||
      patientNameById(r.patientId).toLowerCase().includes(term);
    const matchesType = filterType === "all" || r.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h2 className="page-header-title">Reports</h2>
          <p className="page-header-subtitle">
            Pathology, radiology, and AI screening reports per patient
          </p>
        </div>
        <button type="button" className="page-header-btn" onClick={openNewModal} disabled={patients.length === 0}>
          <FaPlus /> New Report
        </button>
      </div>

      {statusMsg && (
        <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1rem" }}>
          {statusMsg}
        </div>
      )}

      {patients.length === 0 && (
        <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1rem" }}>
          No registered patients yet. Register a patient first to create a report.
        </div>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          background: "#ffffff",
          padding: "10px 14px",
          borderRadius: "8px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          border: "1px solid #e2e8f0",
          marginBottom: "12px",
          flexWrap: "wrap"
        }}
      >
        <div style={{ flex: 1, minWidth: "240px", position: "relative" }}>
          <FaSearch
            style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8", fontSize: "13px" }}
          />
          <input
            type="text"
            placeholder="Search by Patient, Author, Report ID, or Summary..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: "100%",
              padding: "7px 12px 7px 36px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              outline: "none",
              boxSizing: "border-box"
            }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <FaFilter style={{ color: "var(--ux4g-primary)", fontSize: "13px" }} />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            style={{
              padding: "7px 12px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              background: "#ffffff",
              color: "#0f172a",
              cursor: "pointer",
              outline: "none"
            }}
          >
            <option value="all">All Types ({reports.length})</option>
            {REPORT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ux4g-card text-center" style={{ padding: "40px 20px" }}>
          <FaFileMedicalAlt size={40} style={{ color: "var(--ux4g-neutral-400)", marginBottom: "1rem" }} />
          <h3 style={{ color: "var(--ux4g-neutral-700)" }}>No Reports Found</h3>
          <p style={{ color: "var(--ux4g-neutral-500)", fontSize: "0.875rem" }}>
            Try adjusting your search or filter, or create a new report.
          </p>
        </div>
      ) : (
        <div className="patientTableContainer" style={{ borderRadius: "8px" }}>
          <table className="patientTable">
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Patient</th>
                <th>Type</th>
                <th>Author</th>
                <th>Summary</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: "700", color: "var(--ux4g-primary)" }}>{r.id}</td>
                  <td style={{ fontWeight: "600" }}>{patientNameById(r.patientId)}</td>
                  <td>
                    <span className="riskLow">{r.type}</span>
                  </td>
                  <td>{r.author || "—"}</td>
                  <td style={{ maxWidth: "260px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {r.summary || "—"}
                  </td>
                  <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-GB") : "—"}</td>
                  <td>
                    <div className="tableButtons">
                      <button type="button" className="btnOpen" onClick={() => openEditModal(r)} title="Edit Report">
                        <FaEdit /> Edit
                      </button>
                      <button type="button" className="btnDelete" onClick={(e) => handleDelete(r.id, e)} title="Delete Report">
                        <FaTrash /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            background: "rgba(15, 23, 42, 0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backdropFilter: "blur(6px)"
          }}
          onClick={closeModal}
        >
          <div
            className="ux4g-modal-card"
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              width: "600px",
              maxWidth: "94vw",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4)",
              border: "1px solid #e2e8f0"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                background: "linear-gradient(135deg, #1e3a8a 0%, #4f46e5 100%)",
                padding: "18px 24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                color: "#ffffff"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <FaFileMedicalAlt size={20} />
                <h3 style={{ margin: 0, fontSize: "17px", color: "#ffffff" }}>{editingId ? "Edit Report" : "New Report"}</h3>
              </div>
              <FaTimes style={{ cursor: "pointer" }} onClick={closeModal} />
            </div>

            <form onSubmit={handleSubmit} style={{ padding: "22px 24px", display: "grid", gap: "14px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label className="ux4g-label">Patient *</label>
                  <select
                    name="patientId"
                    value={form.patientId}
                    onChange={handleChange}
                    required
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  >
                    <option value="">Select Patient</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="ux4g-label">Report Type *</label>
                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    required
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  >
                    {REPORT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="ux4g-label">Author / Reporting Doctor</label>
                <select
                  name="author"
                  value={form.author}
                  onChange={handleChange}
                  className="ux4g-select"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                >
                  <option value="">-- Select Doctor --</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                  {form.author && !doctors.some((d) => d.name === form.author) && (
                    <option value={form.author}>{form.author}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="ux4g-label">Summary / Findings</label>
                <textarea
                  name="summary"
                  value={form.summary}
                  onChange={handleChange}
                  rows={4}
                  placeholder="e.g. Stage II Oral Cancer, biopsy confirmed SCC..."
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box", resize: "vertical" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
                <button type="button" className="ux4g-btn ux4g-btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="ux4g-btn ux4g-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Report" : "Save Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
