import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { getAllLabTests, fetchLabTestsFromApi, saveLabTest, deleteLabTest } from "../utils/labTestStorage";
import { getAllPatients, fetchPatientsFromApi } from "../utils/patientStorage";
import { fetchDoctors } from "../utils/doctorStorage";
import { FaFlask, FaSearch, FaPlus, FaTimes, FaEdit, FaTrash, FaFilter } from "react-icons/fa";

const TEST_TYPES = [
  "Histopathology Biopsy",
  "Brush Cytology",
  "Toluidine Blue Test",
  "HPV Test",
  "Salivary Biomarker Panel",
  "Complete Blood Count (CBC)",
  "Imaging (CT/MRI)"
];

const STATUSES = ["Pending", "In Progress", "Completed", "Cancelled"];

const EMPTY_FORM = {
  patientId: "",
  testType: TEST_TYPES[0],
  status: "Pending",
  requestedBy: "",
  requestedDate: new Date().toISOString().slice(0, 10),
  result: "",
  resultDate: ""
};

export default function LaboratoryTests() {
  const [labTests, setLabTests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusMsg, setStatusMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLabTests(getAllLabTests());
    setPatients(getAllPatients());
    fetchLabTestsFromApi().then((data) => {
      if (Array.isArray(data)) setLabTests(data);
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

  const openEditModal = (l) => {
    setEditingId(l.id);
    setForm({
      patientId: l.patientId || "",
      testType: l.testType || TEST_TYPES[0],
      status: l.status || "Pending",
      requestedBy: l.requestedBy || "",
      requestedDate: l.requestedDate || "",
      result: l.result || "",
      resultDate: l.resultDate || ""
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
    if (!form.patientId || !form.testType) return;

    setSaving(true);
    const testId = editingId || "LAB-" + Date.now().toString(36).toUpperCase();
    const payload = { id: testId, ...form, createdAt: Date.now() };

    const saved = await saveLabTest(payload);
    setLabTests((prev) => {
      const exists = prev.some((l) => l.id === saved.id);
      return exists ? prev.map((l) => (l.id === saved.id ? saved : l)) : [saved, ...prev];
    });

    setSaving(false);
    setStatusMsg(editingId ? "Lab test updated." : "Lab test requested.");
    setTimeout(() => setStatusMsg(""), 3000);
    closeModal();
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this lab test record?")) return;
    await deleteLabTest(id);
    setLabTests((prev) => prev.filter((l) => l.id !== id));
  };

  const filtered = labTests.filter((l) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      l.id?.toLowerCase().includes(term) ||
      l.requestedBy?.toLowerCase().includes(term) ||
      l.testType?.toLowerCase().includes(term) ||
      patientNameById(l.patientId).toLowerCase().includes(term);
    const matchesStatus = filterStatus === "all" || l.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h2 className="page-header-title">Laboratory Tests</h2>
          <p className="page-header-subtitle">
            Biopsy, cytology, and diagnostic test requests and results per patient
          </p>
        </div>
        <button type="button" className="page-header-btn" onClick={openNewModal} disabled={patients.length === 0}>
          <FaPlus /> New Test Request
        </button>
      </div>

      {statusMsg && (
        <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1rem" }}>
          {statusMsg}
        </div>
      )}

      {patients.length === 0 && (
        <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1rem" }}>
          No registered patients yet. Register a patient first to request a lab test.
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
            placeholder="Search by Patient, Requested By, Test ID, or Type..."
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
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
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
            <option value="all">All Statuses ({labTests.length})</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ux4g-card text-center" style={{ padding: "40px 20px" }}>
          <FaFlask size={40} style={{ color: "var(--ux4g-neutral-400)", marginBottom: "1rem" }} />
          <h3 style={{ color: "var(--ux4g-neutral-700)" }}>No Laboratory Tests Found</h3>
          <p style={{ color: "var(--ux4g-neutral-500)", fontSize: "0.875rem" }}>
            Try adjusting your search or filter, or request a new test.
          </p>
        </div>
      ) : (
        <div className="patientTableContainer" style={{ borderRadius: "8px" }}>
          <table className="patientTable">
            <thead>
              <tr>
                <th>Test ID</th>
                <th>Patient</th>
                <th>Test Type</th>
                <th>Requested By</th>
                <th>Requested Date</th>
                <th>Status</th>
                <th>Result</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => {
                const isDone = l.status === "Completed";
                return (
                  <tr key={l.id}>
                    <td style={{ fontWeight: "700", color: "var(--ux4g-primary)" }}>{l.id}</td>
                    <td style={{ fontWeight: "600" }}>{patientNameById(l.patientId)}</td>
                    <td>{l.testType}</td>
                    <td>{l.requestedBy || "—"}</td>
                    <td>{l.requestedDate || "—"}</td>
                    <td>
                      <span className={isDone ? "statusVerified" : "statusDraft"}>{l.status}</span>
                    </td>
                    <td style={{ maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {l.result || "—"}
                    </td>
                    <td>
                      <div className="tableButtons">
                        <button type="button" className="btnOpen" onClick={() => openEditModal(l)} title="Edit Test">
                          <FaEdit /> Edit
                        </button>
                        <button type="button" className="btnDelete" onClick={(e) => handleDelete(l.id, e)} title="Delete Record">
                          <FaTrash /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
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
              width: "620px",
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
                <FaFlask size={20} />
                <h3 style={{ margin: 0, fontSize: "17px", color: "#ffffff" }}>{editingId ? "Edit Laboratory Test" : "New Test Request"}</h3>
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
                  <label className="ux4g-label">Test Type *</label>
                  <select
                    name="testType"
                    value={form.testType}
                    onChange={handleChange}
                    required
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  >
                    {TEST_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px" }}>
                <div>
                  <label className="ux4g-label">Requested By</label>
                  <select
                    name="requestedBy"
                    value={form.requestedBy}
                    onChange={handleChange}
                    className="ux4g-select"
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Doctor --</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                    {form.requestedBy && !doctors.some((d) => d.name === form.requestedBy) && (
                      <option value={form.requestedBy}>{form.requestedBy}</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="ux4g-label">Requested Date</label>
                  <input
                    type="date"
                    name="requestedDate"
                    value={form.requestedDate}
                    onChange={handleChange}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label className="ux4g-label">Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="ux4g-label">Result</label>
                <textarea
                  name="result"
                  value={form.result}
                  onChange={handleChange}
                  rows={3}
                  placeholder="e.g. Positive for dysplastic changes, biopsy confirms SCC"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box", resize: "vertical" }}
                />
              </div>

              <div>
                <label className="ux4g-label">Result Date</label>
                <input
                  type="date"
                  name="resultDate"
                  value={form.resultDate}
                  onChange={handleChange}
                  style={{ width: "220px", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
                <button type="button" className="ux4g-btn ux4g-btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="ux4g-btn ux4g-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Test" : "Save Test Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
