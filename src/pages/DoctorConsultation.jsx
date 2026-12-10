import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import {
  getAllConsultations,
  fetchConsultationsFromApi,
  saveConsultation,
  deleteConsultation
} from "../utils/doctorConsultationStorage";
import { getAllPatients, fetchPatientsFromApi } from "../utils/patientStorage";
import { fetchDoctors } from "../utils/doctorStorage";
import {
  FaUserMd,
  FaSearch,
  FaPlus,
  FaTimes,
  FaStethoscope,
  FaEdit,
  FaTrash
} from "react-icons/fa";

const EMPTY_FORM = {
  patientId: "",
  doctor: "",
  date: new Date().toISOString().slice(0, 10),
  chiefComplaint: "",
  diagnosis: "",
  notes: "",
  prescription: "",
  followUpDate: "",
  status: "Completed"
};

export default function DoctorConsultation() {
  const [consultations, setConsultations] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusMsg, setStatusMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setConsultations(getAllConsultations());
    setPatients(getAllPatients());
    fetchConsultationsFromApi().then((data) => {
      if (Array.isArray(data)) setConsultations(data);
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

  const openEditModal = (c) => {
    setEditingId(c.id);
    setForm({
      patientId: c.patientId || "",
      doctor: c.doctor || "",
      date: c.date || "",
      chiefComplaint: c.chiefComplaint || "",
      diagnosis: c.diagnosis || "",
      notes: c.notes || "",
      prescription: c.prescription || "",
      followUpDate: c.followUpDate || "",
      status: c.status || "Completed"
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
    if (!form.patientId || !form.doctor || !form.date) return;

    setSaving(true);
    const consultId = editingId || "CON-" + Date.now().toString(36).toUpperCase();
    const payload = { id: consultId, ...form, createdAt: Date.now() };

    const saved = await saveConsultation(payload);
    setConsultations((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
    });

    setSaving(false);
    setStatusMsg(editingId ? "Consultation updated." : "Consultation recorded.");
    setTimeout(() => setStatusMsg(""), 3000);
    closeModal();
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this consultation record?")) return;
    await deleteConsultation(id);
    setConsultations((prev) => prev.filter((c) => c.id !== id));
  };

  const filtered = consultations.filter((c) => {
    const term = searchTerm.toLowerCase();
    return (
      c.doctor?.toLowerCase().includes(term) ||
      c.id?.toLowerCase().includes(term) ||
      patientNameById(c.patientId).toLowerCase().includes(term) ||
      c.diagnosis?.toLowerCase().includes(term)
    );
  });

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h2 className="page-header-title">Doctor Consultation</h2>
          <p className="page-header-subtitle">
            Clinical consultation records, diagnosis, and prescriptions per patient visit
          </p>
        </div>
        <button type="button" className="page-header-btn" onClick={openNewModal} disabled={patients.length === 0}>
          <FaPlus /> New Consultation
        </button>
      </div>

      {statusMsg && (
        <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1rem" }}>
          {statusMsg}
        </div>
      )}

      {patients.length === 0 && (
        <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1rem" }}>
          No registered patients yet. Register a patient first to log a consultation.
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
          marginBottom: "12px"
        }}
      >
        <div style={{ flex: 1, minWidth: "240px", position: "relative" }}>
          <FaSearch
            style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8", fontSize: "13px" }}
          />
          <input
            type="text"
            placeholder="Search by Patient Name, Doctor, Consultation ID, or Diagnosis..."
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
      </div>

      {filtered.length === 0 ? (
        <div className="ux4g-card text-center" style={{ padding: "40px 20px" }}>
          <FaStethoscope size={40} style={{ color: "var(--ux4g-neutral-400)", marginBottom: "1rem" }} />
          <h3 style={{ color: "var(--ux4g-neutral-700)" }}>No Consultation Records Found</h3>
          <p style={{ color: "var(--ux4g-neutral-500)", fontSize: "0.875rem" }}>
            Try adjusting your search, or record a new consultation.
          </p>
        </div>
      ) : (
        <div className="patientTableContainer" style={{ borderRadius: "8px" }}>
          <table className="patientTable">
            <thead>
              <tr>
                <th>Consult ID</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date</th>
                <th>Diagnosis</th>
                <th>Status</th>
                <th>Follow-up</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: "700", color: "var(--ux4g-primary)" }}>{c.id}</td>
                  <td style={{ fontWeight: "600" }}>{patientNameById(c.patientId)}</td>
                  <td>{c.doctor}</td>
                  <td>{c.date}</td>
                  <td>{c.diagnosis || "—"}</td>
                  <td>
                    <span className={c.status === "Completed" ? "statusVerified" : "statusDraft"}>{c.status}</span>
                  </td>
                  <td>{c.followUpDate || "—"}</td>
                  <td>
                    <div className="tableButtons">
                      <button type="button" className="btnOpen" onClick={() => openEditModal(c)} title="Edit Consultation">
                        <FaEdit /> Edit
                      </button>
                      <button type="button" className="btnDelete" onClick={(e) => handleDelete(c.id, e)} title="Delete Record">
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
              width: "640px",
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
                <FaUserMd size={20} />
                <h3 style={{ margin: 0, fontSize: "17px", color: "#ffffff" }}>
                  {editingId ? "Edit Consultation" : "New Doctor Consultation"}
                </h3>
              </div>
              <FaTimes style={{ cursor: "pointer" }} onClick={closeModal} />
            </div>

            <form onSubmit={handleSubmit} style={{ padding: "22px 24px", display: "grid", gap: "14px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label className="ux4g-label">Patient *</label>
                  <select
                    name="patientId"
                    className="ux4g-input"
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
                  <label className="ux4g-label">Consulting Doctor *</label>
                  <select
                    name="doctor"
                    value={form.doctor}
                    onChange={handleChange}
                    required
                    className="ux4g-select"
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  >
                    <option value="">-- Select Doctor --</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                    {form.doctor && !doctors.some((d) => d.name === form.doctor) && (
                      <option value={form.doctor}>{form.doctor}</option>
                    )}
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px" }}>
                <div>
                  <label className="ux4g-label">Consultation Date *</label>
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    required
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label className="ux4g-label">Follow-up Date</label>
                  <input
                    type="date"
                    name="followUpDate"
                    value={form.followUpDate}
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
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="ux4g-label">Chief Complaint</label>
                <input
                  type="text"
                  name="chiefComplaint"
                  value={form.chiefComplaint}
                  onChange={handleChange}
                  placeholder="e.g. Non-healing ulcer, 3 weeks"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label className="ux4g-label">Diagnosis</label>
                <input
                  type="text"
                  name="diagnosis"
                  value={form.diagnosis}
                  onChange={handleChange}
                  placeholder="e.g. Stage II Oral Cancer"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label className="ux4g-label">Prescription / Medications</label>
                <textarea
                  name="prescription"
                  value={form.prescription}
                  onChange={handleChange}
                  rows={2}
                  placeholder="e.g. Drug A 2mg daily, after meals"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box", resize: "vertical" }}
                />
              </div>

              <div>
                <label className="ux4g-label">Clinical Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Additional observations, advice, referrals..."
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box", resize: "vertical" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
                <button type="button" className="ux4g-btn ux4g-btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="ux4g-btn ux4g-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Consultation" : "Save Consultation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
