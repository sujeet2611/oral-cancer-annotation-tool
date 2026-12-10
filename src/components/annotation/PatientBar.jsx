import React, { useState, useRef } from "react";
import {
  FaUserInjured,
  FaUpload,
  FaSave,
  FaPaperPlane,
  FaMicroscope,
  FaFilePdf,
  FaImage,
  FaExchangeAlt,
  FaTimes,
  FaCheckCircle,
  FaExclamationTriangle
} from "react-icons/fa";

export default function PatientBar({
  patientInfo,
  allPatients = [],
  selectedPatientId,
  onSwitchPatient,
  onImageUpload,
  onSaveDraft,
  onSubmitReport,
  onDownloadReport,
  onDownloadImage,
  imageLoaded,
  verificationStatus = "Draft",
  imagingModality = "auto",
  submitButtonText = "Submit Report",
  showSubmitButton = true
}) {
  // Replace image confirmation modal state
  const [showReplaceModal, setShowReplaceModal] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const [pendingPreview, setPendingPreview] = useState(null);
  const replaceInputRef = useRef(null);

  // Helper for dynamic clinical risk chip styling
  const getRiskClass = (risk) => {
    if (!risk) return "risk-neutral";
    const r = String(risk).toLowerCase();
    if (r.includes("high") || r.includes("malignant") || r.includes("severe")) return "risk-high";
    if (r.includes("mod") || r.includes("pre-cancer") || r.includes("suspicious")) return "risk-moderate";
    if (r.includes("low") || r.includes("benign") || r.includes("control")) return "risk-low";
    return "risk-neutral";
  };

  // Helper to remove any internal dataset tags like [GMCH RGB] or [GMCH UV-LED] from patient name
  const cleanName = (name) =>
    !name ? "" : String(name).replace(/\s*\[.*?\]\s*/g, " ").replace(/\s+/g, " ").trim();

  // When the doctor picks a replacement file — show preview + confirm modal
  const handleReplaceFileSelected = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setPendingFile(file);
    setPendingPreview(URL.createObjectURL(file));
    setShowReplaceModal(true);
    // Reset file input so the same file can be re-selected if needed
    e.target.value = "";
  };

  // Doctor confirms the replacement
  const handleConfirmReplace = () => {
    if (pendingFile) {
      onImageUpload(pendingFile);
    }
    setShowReplaceModal(false);
    setPendingFile(null);
    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    setPendingPreview(null);
  };

  // Doctor cancels — keep existing image
  const handleCancelReplace = () => {
    setShowReplaceModal(false);
    setPendingFile(null);
    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    setPendingPreview(null);
  };

  return (
    <>
      <div className="patient-annotation-bar">
        {/* LEFT: PATIENT CLINICAL CONTEXT & SELECTOR */}
        <div className="patient-info-summary">
          <div className="patient-avatar-badge" title="Clinical Patient Record">
            <FaUserInjured />
          </div>

          <div className="patient-details-text">
            <div className="patient-name-id-row">
              {allPatients.length > 0 ? (
                <div className="patient-select-wrapper">
                  <select
                    className="patient-select-dropdown"
                    value={selectedPatientId || ""}
                    onChange={(e) => onSwitchPatient(e.target.value)}
                    title="Switch patient record"
                  >
                    <option value="">-- Select Patient --</option>
                    {allPatients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {cleanName(p.name)} ({p.id})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <h4 className="patient-static-name">{cleanName(patientInfo.name)}</h4>
              )}

              <span className="patient-id-badge" title="Patient Registry ID">
                {patientInfo.id || "N/A"}
              </span>
            </div>

            <div className="patient-meta-tags">
              <span className="patient-meta-item">
                <strong>Age/Sex:</strong> {patientInfo.ageSex || "--"}
              </span>
              <span className="dot-divider">•</span>
              <span className="patient-meta-item">
                <strong>Clinical Risk:</strong>{" "}
                <span className={`risk-pill ${getRiskClass(patientInfo.riskCategory)}`}>
                  {patientInfo.riskCategory || "Not Assessed"}
                </span>
              </span>
              <span className="dot-divider">•</span>
              <span className="patient-meta-item">
                <strong>Exam Date:</strong> {patientInfo.date || "Recent"}
              </span>
            </div>
          </div>
        </div>

        {/* CENTER: MODALITY & VERIFICATION STATUS BADGE */}
        <div className="modality-status-badge">
          <div className={`modality-icon-circle ${imagingModality === "uvled" ? "uv" : "wle"}`}>
            <FaMicroscope />
          </div>
          <div className="modality-content">
            <span className="modality-title">
              {imagingModality === "uvled"
                ? "UV/Blue LED Autofluorescence (FVL)"
                : imagingModality === "wle"
                ? "White-Light Oral Mucosal Examination"
                : "Dual-Modality Oral Mucosal Examination"}
            </span>
            <div className="status-row">
              <span className={`status-tag ${verificationStatus === "Verified" ? "verified" : "draft"}`}>
                <span className="status-dot"></span>
                {verificationStatus === "Verified" ? "Verified Diagnosis" : "Draft Annotation"}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: TOP ACTION BUTTONS - UNIFIED 36px HEIGHT */}
        <div className="header-action-buttons">
          {!imageLoaded ? (
            <label className="header-action-btn upload-btn" title="Upload an oral cavity image for this patient">
              <FaUpload />
              <span>Upload Image</span>
              <input
                type="file"
                accept="image/png, image/jpeg, image/jpg"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    onImageUpload(e.target.files[0]);
                  }
                }}
                style={{ display: "none" }}
              />
            </label>
          ) : (
            <>
              <label
                className="header-action-btn replace-btn"
                title="Replace the current image with a new one (existing annotations will be cleared)"
              >
                <FaExchangeAlt />
                <span>Replace Image</span>
                <input
                  ref={replaceInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/jpg"
                  onChange={handleReplaceFileSelected}
                  style={{ display: "none" }}
                />
              </label>

              {onDownloadImage && (
                <button
                  type="button"
                  className="header-action-btn download-img-btn"
                  onClick={onDownloadImage}
                  title="Download Annotated Image (PNG)"
                >
                  <FaImage />
                  <span>Download Image</span>
                </button>
              )}

              {onDownloadReport && (
                <button
                  type="button"
                  className="header-action-btn download-btn"
                  onClick={onDownloadReport}
                  title="Download PDF Clinical Report"
                >
                  <FaFilePdf />
                  <span>Download Report</span>
                </button>
              )}

              {onSaveDraft && (
                <button
                  type="button"
                  className="header-action-btn save-btn"
                  onClick={onSaveDraft}
                  title="Save annotation state locally and to database"
                >
                  <FaSave />
                  <span>Save Patient</span>
                </button>
              )}

              {onSubmitReport && showSubmitButton && (
                <button
                  type="button"
                  className="header-action-btn submit-btn"
                  onClick={onSubmitReport}
                  title="Submit clinical annotation report to registry"
                >
                  <FaPaperPlane />
                  <span>{submitButtonText}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════════════
          REPLACE IMAGE CONFIRMATION MODAL
          ════════════════════════════════════════════════ */}
      {showReplaceModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0, 0, 0, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backdropFilter: "blur(4px)"
          }}
          onClick={handleCancelReplace}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              boxShadow: "0 25px 60px rgba(0,0,0,0.35)",
              width: "480px",
              maxWidth: "94vw",
              overflow: "hidden",
              animation: "fadeSlideIn 0.2s ease"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div
              style={{
                background: "linear-gradient(135deg, #f59e0b, #d97706)",
                padding: "18px 22px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <FaExchangeAlt style={{ color: "#fff", fontSize: "18px" }} />
                <span style={{ color: "#fff", fontWeight: "700", fontSize: "16px" }}>
                  Replace Clinical Image
                </span>
              </div>
              <button
                onClick={handleCancelReplace}
                style={{
                  background: "rgba(255,255,255,0.2)",
                  border: "none",
                  borderRadius: "6px",
                  color: "#fff",
                  width: "28px",
                  height: "28px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "14px"
                }}
              >
                <FaTimes />
              </button>
            </div>

            {/* MODAL BODY */}
            <div style={{ padding: "22px" }}>
              {/* WARNING NOTICE */}
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                  background: "#fef3c7",
                  border: "1px solid #fde68a",
                  borderLeft: "4px solid #f59e0b",
                  borderRadius: "8px",
                  padding: "12px 14px",
                  marginBottom: "18px"
                }}
              >
                <FaExclamationTriangle style={{ color: "#d97706", fontSize: "16px", marginTop: "2px", flexShrink: 0 }} />
                <div style={{ fontSize: "13px", color: "#92400e", lineHeight: "1.5" }}>
                  <strong>All current annotations will be cleared.</strong> Replacing the image resets
                  all drawn regions for patient <strong>{cleanName(patientInfo.name)}</strong> ({patientInfo.id}).
                  This action cannot be undone.
                </div>
              </div>

              {/* IMAGE PREVIEW */}
              {pendingPreview && (
                <div style={{ marginBottom: "18px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "8px" }}>
                    📋 NEW IMAGE PREVIEW
                  </div>
                  <div
                    style={{
                      border: "2px solid #e2e8f0",
                      borderRadius: "10px",
                      overflow: "hidden",
                      background: "#0f172a",
                      maxHeight: "220px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    <img
                      src={pendingPreview}
                      alt="Replacement preview"
                      style={{
                        maxWidth: "100%",
                        maxHeight: "220px",
                        objectFit: "contain",
                        display: "block"
                      }}
                    />
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b", marginTop: "6px" }}>
                    📄 {pendingFile?.name} ({pendingFile ? (pendingFile.size / 1024).toFixed(1) : ""}KB)
                  </div>
                </div>
              )}

              {/* ACTION BUTTONS */}
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  onClick={handleCancelReplace}
                  style={{
                    padding: "10px 20px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    color: "#334155",
                    fontWeight: "600",
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px"
                  }}
                >
                  <FaTimes /> Keep Current Image
                </button>
                <button
                  onClick={handleConfirmReplace}
                  style={{
                    padding: "10px 22px",
                    borderRadius: "8px",
                    border: "none",
                    background: "linear-gradient(135deg, #f59e0b, #d97706)",
                    color: "#ffffff",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 4px 12px rgba(245, 158, 11, 0.35)"
                  }}
                >
                  <FaCheckCircle /> Yes, Replace Image
                </button>
              </div>
            </div>
          </div>

          {/* Keyframe for modal entrance */}
          <style>{`
            @keyframes fadeSlideIn {
              from { opacity: 0; transform: translateY(-16px) scale(0.97); }
              to   { opacity: 1; transform: translateY(0)    scale(1);    }
            }
          `}</style>
        </div>
      )}
    </>
  );
}
