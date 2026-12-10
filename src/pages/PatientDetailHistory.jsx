import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { getPatientById, fetchPatientsFromApi } from "../utils/patientStorage";
import { fetchConsultationsFromApi } from "../utils/doctorConsultationStorage";
import { fetchReportsFromApi } from "../utils/reportStorage";
import { fetchPrescriptionsFromApi } from "../utils/prescriptionStorage";
import { fetchLabTestsFromApi } from "../utils/labTestStorage";
import {
  FaArrowLeft,
  FaUserInjured,
  FaUserMd,
  FaFileMedicalAlt,
  FaPills,
  FaFlask,
  FaPhone,
  FaEnvelope
} from "react-icons/fa";

export default function PatientDetailHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [consultations, setConsultations] = useState([]);
  const [reports, setReports] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      await fetchPatientsFromApi();
      const p = getPatientById(id);
      const [c, r, rx, l] = await Promise.all([
        fetchConsultationsFromApi(),
        fetchReportsFromApi(),
        fetchPrescriptionsFromApi(),
        fetchLabTestsFromApi()
      ]);
      if (cancelled) return;
      setPatient(p && p.id === id ? p : p);
      setConsultations((c || []).filter((x) => x.patientId === id));
      setReports((r || []).filter((x) => x.patientId === id));
      setPrescriptions((rx || []).filter((x) => x.patientId === id));
      setLabTests((l || []).filter((x) => x.patientId === id));
      setLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <Layout>
        <div className="page-header">
          <h2 className="page-header-title">Loading patient history...</h2>
        </div>
      </Layout>
    );
  }

  if (!patient || patient.id !== id) {
    return (
      <Layout>
        <div className="ux4g-card text-center" style={{ padding: "40px 20px" }}>
          <FaUserInjured size={40} style={{ color: "var(--ux4g-neutral-400)", marginBottom: "1rem" }} />
          <h3 style={{ color: "var(--ux4g-neutral-700)" }}>Patient Not Found</h3>
          <p style={{ color: "var(--ux4g-neutral-500)", fontSize: "0.875rem", marginBottom: "1rem" }}>
            No patient record exists for ID "{id}".
          </p>
          <button type="button" className="ux4g-btn ux4g-btn-primary" onClick={() => navigate("/patients")}>
            <FaArrowLeft /> Back to Patient Directory
          </button>
        </div>
      </Layout>
    );
  }

  const timeline = [
    ...consultations.map((c) => ({ type: "Consultation", date: c.date, createdAt: c.createdAt, icon: <FaUserMd />, color: "#4f46e5", data: c })),
    ...reports.map((r) => ({ type: "Report", date: r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-GB") : "", createdAt: r.createdAt, icon: <FaFileMedicalAlt />, color: "#0b4f8a", data: r })),
    ...prescriptions.map((p) => ({ type: "Prescription", date: p.date, createdAt: p.createdAt, icon: <FaPills />, color: "#059669", data: p })),
    ...labTests.map((l) => ({ type: "Lab Test", date: l.requestedDate, createdAt: l.createdAt, icon: <FaFlask />, color: "#c25400", data: l }))
  ].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h2 className="page-header-title">Patient History — {patient.name}</h2>
          <p className="page-header-subtitle">{patient.id} · Complete clinical timeline across all modules</p>
        </div>
        <button type="button" className="ux4g-btn ux4g-btn-ghost" onClick={() => navigate("/patients")}>
          <FaArrowLeft /> Back to Directory
        </button>
      </div>

      {/* PATIENT SUMMARY CARD */}
      <div
        className="ux4g-card"
        style={{ padding: "20px 24px", marginBottom: "16px", display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "center" }}
      >
        <div>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Age / Gender</div>
          <div style={{ fontSize: "15px", fontWeight: 600 }}>{patient.age || "—"} / {patient.gender || "—"}</div>
        </div>
        <div>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Risk Category</div>
          <div style={{ fontSize: "15px", fontWeight: 600 }}>
            <span className={(patient.riskCategory || "").toLowerCase().includes("high") ? "riskHigh" : "riskLow"}>
              {patient.riskCategory || "Not Assessed"}
            </span>
          </div>
        </div>
        <div>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Verification</div>
          <div style={{ fontSize: "15px", fontWeight: 600 }}>
            <span className={patient.verificationStatus === "Verified" ? "statusVerified" : "statusDraft"}>
              {patient.verificationStatus || "Draft"}
            </span>
          </div>
        </div>
        {patient.contact && (
          <div>
            <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}><FaPhone /> Contact</div>
            <div style={{ fontSize: "15px", fontWeight: 600 }}>{patient.contact}</div>
          </div>
        )}
        {patient.email && (
          <div>
            <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}><FaEnvelope /> Email</div>
            <div style={{ fontSize: "15px", fontWeight: 600 }}>{patient.email}</div>
          </div>
        )}
        <div style={{ marginLeft: "auto", display: "flex", gap: "8px" }}>
          <button type="button" className="ux4g-btn ux4g-btn-primary ux4g-btn-sm" onClick={() => navigate(`/data-annotation?patientId=${patient.id}`)}>
            View & Annotate
          </button>
        </div>
      </div>

      {/* TIMELINE */}
      {timeline.length === 0 ? (
        <div className="ux4g-card text-center" style={{ padding: "40px 20px" }}>
          <FaUserInjured size={40} style={{ color: "var(--ux4g-neutral-400)", marginBottom: "1rem" }} />
          <h3 style={{ color: "var(--ux4g-neutral-700)" }}>No Clinical Records Yet</h3>
          <p style={{ color: "var(--ux4g-neutral-500)", fontSize: "0.875rem" }}>
            No consultations, reports, prescriptions, or lab tests recorded for this patient yet.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {timeline.map((item, i) => (
            <div
              key={i}
              className="ux4g-card"
              style={{ padding: "14px 18px", display: "flex", gap: "14px", alignItems: "flex-start", borderLeft: `4px solid ${item.color}` }}
            >
              <div style={{ color: item.color, fontSize: "18px", marginTop: "2px" }}>{item.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                  <strong style={{ fontSize: "13px", color: item.color }}>{item.type}</strong>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>{item.date || "—"}</span>
                </div>
                {item.type === "Consultation" && (
                  <div style={{ fontSize: "13px", color: "#334155" }}>
                    <strong>{item.data.doctor}</strong> — {item.data.diagnosis || "No diagnosis recorded"}
                    {item.data.notes && <div style={{ color: "#64748b", marginTop: "2px" }}>{item.data.notes}</div>}
                  </div>
                )}
                {item.type === "Report" && (
                  <div style={{ fontSize: "13px", color: "#334155" }}>
                    <strong>{item.data.type}</strong> by {item.data.author || "—"}
                    {item.data.summary && <div style={{ color: "#64748b", marginTop: "2px" }}>{item.data.summary}</div>}
                  </div>
                )}
                {item.type === "Prescription" && (
                  <div style={{ fontSize: "13px", color: "#334155" }}>
                    <strong>{item.data.doctor}</strong> — {item.data.medications}
                    {item.data.notes && <div style={{ color: "#64748b", marginTop: "2px" }}>{item.data.notes}</div>}
                  </div>
                )}
                {item.type === "Lab Test" && (
                  <div style={{ fontSize: "13px", color: "#334155" }}>
                    <strong>{item.data.testType}</strong> — {item.data.status}
                    {item.data.result && <div style={{ color: "#64748b", marginTop: "2px" }}>{item.data.result}</div>}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
