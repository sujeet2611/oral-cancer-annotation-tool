import React, { useState, useEffect } from "react";
import { FaBrain, FaCut, FaTimes, FaCheckCircle, FaSpinner,
         FaFileMedical, FaDownload, FaWifi, FaExclamationTriangle } from "react-icons/fa";
import { checkBackendHealth, callMedSAMSegment, callMedGemmaReport } from "../../utils/medAIClient";

export default function MedAIPanel({
  imageSrc,
  imageWidth,
  imageHeight,
  patientInfo,
  annotations,
  onMedSAMSegmentsDone  // callback: receives array of { annotationId, points, confidence }
}) {
  const [backendStatus, setBackendStatus] = useState(null); // null | { connected, medsam, medgemma }
  const [medsamState, setMedsamState]     = useState("idle");   // idle | running | done | error
  const [medgemmaState, setMedgemmaState] = useState("idle");   // idle | running | done | error
  const [medsamResult, setMedsamResult]   = useState(null);
  const [medgemmaResult, setMedgemmaResult] = useState(null);
  const [reportVisible, setReportVisible]   = useState(false);

  // ── Check backend health on mount ──
  useEffect(() => {
    checkBackendHealth().then(setBackendStatus);
  }, []);

  const safeAnns = Array.isArray(annotations) ? annotations : [];

  // ─────────────────────────────────────────────────────
  // Run MedSAM on all annotations that have bounding boxes
  // ─────────────────────────────────────────────────────
  const handleRunMedSAM = async () => {
    if (!imageSrc) return alert("Please upload a patient image first.");
    if (safeAnns.length === 0) return alert("Please annotate at least one lesion region before running MedSAM.");

    setMedsamState("running");
    setMedsamResult(null);

    const results = [];
    for (const ann of safeAnns) {
      if (!ann) continue;
      let bbox;
      if (ann.type === "rectangle" && ann.geometry) {
        const g = ann.geometry;
        bbox = [g.x, g.y, g.x + g.width, g.y + g.height];
      } else if (ann.type === "polygon" && ann.geometry?.points?.length) {
        const xs = ann.geometry.points.map(p => p.x);
        const ys = ann.geometry.points.map(p => p.y);
        bbox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      } else if (ann.type === "circle" && ann.geometry) {
        const g = ann.geometry;
        bbox = [g.x - g.radius, g.y - g.radius, g.x + g.radius, g.y + g.radius];
      } else {
        // Point or unknown shape — use a default region around it
        const g = ann.geometry || { x: imageWidth / 2, y: imageHeight / 2 };
        const margin = Math.min(imageWidth, imageHeight) * 0.15;
        bbox = [g.x - margin, g.y - margin, g.x + margin, g.y + margin];
      }

      const res = await callMedSAMSegment({ imageSrc, bbox, imageWidth, imageHeight });
      results.push({ annotationId: ann.id, cancerType: ann.cancerType, ...res });
    }

    setMedsamResult({ segments: results, totalPoints: results.reduce((a, r) => a + r.point_count, 0) });
    setMedsamState("done");

    // Notify parent with segmentation data (for dataset export — no canvas overlay)
    if (onMedSAMSegmentsDone) onMedSAMSegmentsDone(results);
  };

  // ─────────────────────────────────────────────────────
  // Run MedGemma clinical report generation
  // ─────────────────────────────────────────────────────
  const handleRunMedGemma = async () => {
    if (!imageSrc) return alert("Please upload a patient image first.");

    setMedgemmaState("running");
    setMedgemmaResult(null);

    const doctorObs = safeAnns.find(a => a && a.doctorObservation)?.doctorObservation || "";
    const result = await callMedGemmaReport({ imageSrc, patientInfo, annotations: safeAnns, doctorObservation: doctorObs });
    setMedgemmaResult(result);
    setMedgemmaState("done");
    setReportVisible(true);
  };

  // ─────────────────────────────────────────────────────
  // Download report as .txt
  // ─────────────────────────────────────────────────────
  const handleDownloadReport = () => {
    if (!medgemmaResult?.report_text) return;
    const blob = new Blob([medgemmaResult.report_text], { type: "text/plain;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `MedGemma_Clinical_Report_${patientInfo.id || "Patient"}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const isConnected = backendStatus?.connected;
  const urgencyColor = (urgency = "") => {
    if (urgency.includes("URGENT")) return "#ef4444";
    if (urgency.includes("HIGH"))   return "#f59e0b";
    if (urgency.includes("MODERATE")) return "#3b82f6";
    return "#10b981";
  };

  return (
    <div className="medai-panel-wrapper">
      {/* ── HEADER ── */}
      <div className="medai-panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <FaBrain style={{ color: "#8b5cf6", fontSize: "18px" }} />
          <span style={{ fontWeight: "700", fontSize: "14px", color: "#1e293b" }}>
            MedSAM + MedGemma
          </span>
        </div>
        <div className="medai-status-pill" data-connected={isConnected}>
          <FaWifi style={{ fontSize: "11px" }} />
          {backendStatus === null ? "Checking..." : isConnected ? `Connected` : "Demo Mode"}
        </div>
      </div>

      {/* ── DEMO BANNER ── */}
      {backendStatus !== null && !isConnected && (
        <div className="medai-demo-banner">
          <FaExclamationTriangle style={{ flexShrink: 0 }} />
          <span>Backend server offline — running in Demo Mode. Start <code>backend/start_server.bat</code> to enable real AI.</span>
        </div>
      )}

      {/* ── MEDSAM SECTION ── */}
      <div className="medai-section">
        <div className="medai-section-title">
          <FaCut style={{ color: "#6366f1" }} />
          <span>MedSAM Lesion Segmentation</span>
          {isConnected && <span className="medai-model-badge medsam">{backendStatus.medsam}</span>}
        </div>
        <p className="medai-section-desc">
          Extracts precise lesion boundary coordinates from each annotated ROI.
          Coordinates are <strong>stored for DeepNet training</strong> — not overlaid on image.
        </p>
        <button
          className={`medai-run-btn medsam-btn ${medsamState === "running" ? "running" : ""}`}
          onClick={handleRunMedSAM}
          disabled={medsamState === "running" || !imageSrc}
        >
          {medsamState === "running"
            ? <><FaSpinner className="spin" /> Segmenting with MedSAM...</>
            : <><FaCut /> Run MedSAM Segmentation</>
          }
        </button>

        {medsamState === "done" && medsamResult && (
          <div className="medai-result-card medsam">
            <FaCheckCircle style={{ color: "#10b981", flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: "700", fontSize: "13px", color: "#065f46" }}>
                MedSAM Segmentation Complete
              </div>
              <div style={{ fontSize: "12px", color: "#374151", marginTop: "4px" }}>
                {medsamResult.segments.length} lesion(s) segmented •{" "}
                {medsamResult.totalPoints} boundary coordinates extracted
              </div>
              <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "2px" }}>
                {medsamResult.segments[0]?.mode === "demo"
                  ? "⚠️ Demo Mode — Connect backend for real MedSAM inference"
                  : "✅ Real MedSAM inference completed"}
              </div>
              <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "2px" }}>
                Coordinates saved to training dataset (Excel/CSV)
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="medai-divider" />

      {/* ── MEDGEMMA SECTION ── */}
      <div className="medai-section">
        <div className="medai-section-title">
          <FaBrain style={{ color: "#8b5cf6" }} />
          <span>MedGemma Clinical Report</span>
          {isConnected && <span className="medai-model-badge medgemma">{backendStatus.medgemma}</span>}
        </div>
        <p className="medai-section-desc">
          Generates a structured clinical report with ICD-10 diagnosis, management plan, and prognosis based on annotated lesions.
        </p>
        <button
          className={`medai-run-btn medgemma-btn ${medgemmaState === "running" ? "running" : ""}`}
          onClick={handleRunMedGemma}
          disabled={medgemmaState === "running" || !imageSrc}
        >
          {medgemmaState === "running"
            ? <><FaSpinner className="spin" /> Generating Report...</>
            : <><FaFileMedical /> Generate MedGemma Report</>
          }
        </button>

        {medgemmaState === "done" && medgemmaResult && (
          <>
            {/* Quick summary card */}
            <div className="medai-result-card medgemma" style={{ borderLeftColor: urgencyColor(medgemmaResult.urgency) }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: "700", fontSize: "13px", color: "#1e293b" }}>
                  {medgemmaResult.primary_diagnosis}
                </div>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                  ICD-10: {medgemmaResult.icd10}
                </div>
                <div style={{
                  fontSize: "12px",
                  fontWeight: "700",
                  color: urgencyColor(medgemmaResult.urgency),
                  marginTop: "4px"
                }}>
                  {medgemmaResult.urgency}
                </div>
                {medgemmaResult.mode === "demo" && (
                  <div style={{ fontSize: "11px", color: "#92400e", marginTop: "2px" }}>
                    ⚠️ Demo Mode — Connect backend for real MedGemma inference
                  </div>
                )}
              </div>
            </div>

            {/* Toggle full report */}
            <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
              <button
                className="medai-toggle-report-btn"
                onClick={() => setReportVisible(v => !v)}
              >
                {reportVisible ? <FaTimes /> : <FaFileMedical />}
                {reportVisible ? "Hide Full Report" : "View Full Report"}
              </button>
              <button className="medai-download-btn" onClick={handleDownloadReport}>
                <FaDownload /> Download
              </button>
            </div>

            {/* Full report text */}
            {reportVisible && (
              <div className="medai-report-text">
                <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", margin: 0, fontSize: "11px", lineHeight: "1.6" }}>
                  {medgemmaResult.report_text}
                </pre>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
