import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { getAllPrescriptions, fetchPrescriptionsFromApi, savePrescription, deletePrescription } from "../utils/prescriptionStorage";
import { getAllPatients, fetchPatientsFromApi } from "../utils/patientStorage";
import { getAllConsultations, fetchConsultationsFromApi } from "../utils/doctorConsultationStorage";
import { getAllReports, fetchReportsFromApi } from "../utils/reportStorage";
import { getAllLabTests, fetchLabTestsFromApi } from "../utils/labTestStorage";
import { fetchDoctors } from "../utils/doctorStorage";
import { useAuth } from "../context/AuthContext";
import { printPrescriptionDocument } from "../utils/prescriptionPrint";
import { FaPills, FaSearch, FaPlus, FaTimes, FaEdit, FaTrash, FaPrint } from "react-icons/fa";

const EMPTY_FORM = {
  patientId: "",
  doctor: "",
  date: new Date().toISOString().slice(0, 10),
  medications: "",
  notes: ""
};

export default function Prescription() {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [reports, setReports] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusMsg, setStatusMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [printingId, setPrintingId] = useState(null);

  useEffect(() => {
    setPrescriptions(getAllPrescriptions());
    setPatients(getAllPatients());
    setConsultations(getAllConsultations());
    setReports(getAllReports());
    setLabTests(getAllLabTests());
    fetchPrescriptionsFromApi().then((data) => {
      if (Array.isArray(data)) setPrescriptions(data);
    });
    fetchPatientsFromApi().then((data) => {
      if (Array.isArray(data)) setPatients(data);
    });
    fetchConsultationsFromApi().then((data) => {
      if (Array.isArray(data)) setConsultations(data);
    });
    fetchReportsFromApi().then((data) => {
      if (Array.isArray(data)) setReports(data);
    });
    fetchLabTestsFromApi().then((data) => {
      if (Array.isArray(data)) setLabTests(data);
    });
    fetchDoctors().then((list) => setDoctors(list));
  }, []);

  const patientNameById = (id) => patients.find((p) => p.id === id)?.name || id;

  const openNewModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, patientId: patients[0]?.id || "" });
    setIsModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingId(p.id);
    setForm({
      patientId: p.patientId || "",
      doctor: p.doctor || "",
      date: p.date || "",
      medications: p.medications || "",
      notes: p.notes || ""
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
    if (!form.patientId || !form.doctor) return;

    setSaving(true);
    const prescriptionId = editingId || "RX-" + Date.now().toString(36).toUpperCase();
    const payload = { id: prescriptionId, ...form, createdAt: Date.now() };

    const saved = await savePrescription(payload);
    setPrescriptions((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
    });

    setSaving(false);
    setStatusMsg(editingId ? "Prescription updated." : "Prescription saved.");
    setTimeout(() => setStatusMsg(""), 3000);
    closeModal();
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this prescription?")) return;
    await deletePrescription(id);
    setPrescriptions((prev) => prev.filter((p) => p.id !== id));
  };

  const handlePrint = async (p, e) => {
    if (e) e.stopPropagation();
    setPrintingId(p.id);
    try {
      const patient = patients.find((pat) => pat.id === p.patientId) || null;
      const patientConsultations = consultations.filter((c) => c.patientId === p.patientId);
      const patientReports = reports.filter((r) => r.patientId === p.patientId);
      const patientLabTests = labTests.filter((l) => l.patientId === p.patientId);
      const matchedDoctor = doctors.find((d) => d.name === p.doctor) || {};
      const doctorDetails = {
        name: p.doctor || matchedDoctor.name || user?.name || "Attending Clinician",
        phone: matchedDoctor.phone || (user?.name === p.doctor ? user?.phone : "") || user?.phone || "+91-172-2665253",
        email: matchedDoctor.email || (user?.name === p.doctor ? user?.email : "") || ""
      };
      await printPrescriptionDocument({
        prescription: p,
        patient,
        doctorDetails,
        consultations: patientConsultations,
        reports: patientReports,
        labTests: patientLabTests
      });
    } catch (err) {
      console.error("Failed to print prescription:", err);
      alert("Unable to prepare prescription print view. Please try again.");
    } finally {
      setPrintingId(null);
    }
  };

  const filtered = prescriptions.filter((p) => {
    const term = searchTerm.toLowerCase();
    return (
      p.id?.toLowerCase().includes(term) ||
      p.doctor?.toLowerCase().includes(term) ||
      p.medications?.toLowerCase().includes(term) ||
      patientNameById(p.patientId).toLowerCase().includes(term)
    );
  });

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h2 className="page-header-title">Prescription</h2>
          <p className="page-header-subtitle">
            Medication prescriptions issued per patient visit
          </p>
        </div>
        <button type="button" className="page-header-btn" onClick={openNewModal} disabled={patients.length === 0}>
          <FaPlus /> New Prescription
        </button>
      </div>

      {statusMsg && (
        <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1rem" }}>
          {statusMsg}
        </div>
      )}

      {patients.length === 0 && (
        <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1rem" }}>
          No registered patients yet. Register a patient first to issue a prescription.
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
            placeholder="Search by Patient, Doctor, Prescription ID, or Medication..."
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
          <FaPills size={40} style={{ color: "var(--ux4g-neutral-400)", marginBottom: "1rem" }} />
          <h3 style={{ color: "var(--ux4g-neutral-700)" }}>No Prescriptions Found</h3>
          <p style={{ color: "var(--ux4g-neutral-500)", fontSize: "0.875rem" }}>
            Try adjusting your search, or issue a new prescription.
          </p>
        </div>
      ) : (
        <div className="patientTableContainer" style={{ borderRadius: "8px" }}>
          <table className="patientTable">
            <thead>
              <tr>
                <th>Prescription ID</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date</th>
                <th>Medications</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: "700", color: "var(--ux4g-primary)" }}>{p.id}</td>
                  <td style={{ fontWeight: "600" }}>{patientNameById(p.patientId)}</td>
                  <td>{p.doctor}</td>
                  <td>{p.date}</td>
                  <td style={{ maxWidth: "260px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.medications || "—"}
                  </td>
                  <td>
                    <div className="tableButtons">
                      <button
                        type="button"
                        className="btnOpen"
                        onClick={(e) => handlePrint(p, e)}
                        disabled={printingId === p.id}
                        title="Print Prescription (GMCH Format)"
                        aria-label={`Print prescription ${p.id}`}
                        style={{ backgroundColor: "#0b4f8a", color: "#ffffff" }}
                      >
                        <FaPrint /> {printingId === p.id ? "Preparing..." : "Print"}
                      </button>
                      <button type="button" className="btnOpen" onClick={() => openEditModal(p)} title="Edit Prescription">
                        <FaEdit /> Edit
                      </button>
                      <button type="button" className="btnDelete" onClick={(e) => handleDelete(p.id, e)} title="Delete Prescription">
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
                <FaPills size={20} />
                <h3 style={{ margin: 0, fontSize: "17px", color: "#ffffff" }}>{editingId ? "Edit Prescription" : "New Prescription"}</h3>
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
                  <label className="ux4g-label">Prescribing Doctor *</label>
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

              <div>
                <label className="ux4g-label">Date</label>
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  style={{ width: "220px", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label className="ux4g-label">Medications (Optional)</label>
                <textarea
                  name="medications"
                  value={form.medications}
                  onChange={handleChange}
                  rows={3}
                  placeholder="e.g. Drug A 2mg daily, after meals (leave blank if no medicines prescribed)"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box", resize: "vertical" }}
                />
              </div>

              <div>
                <label className="ux4g-label">Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={2}
                  placeholder="Additional instructions..."
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box", resize: "vertical" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
                {editingId && (
                  <button
                    type="button"
                    className="ux4g-btn"
                    style={{ backgroundColor: "#0b4f8a", color: "#ffffff", marginRight: "auto" }}
                    onClick={(e) => handlePrint({ id: editingId, ...form }, e)}
                    disabled={printingId === editingId}
                  >
                    <FaPrint /> {printingId === editingId ? "Preparing..." : "Print Prescription"}
                  </button>
                )}
                <button type="button" className="ux4g-btn ux4g-btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="ux4g-btn ux4g-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Prescription" : "Save Prescription"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
