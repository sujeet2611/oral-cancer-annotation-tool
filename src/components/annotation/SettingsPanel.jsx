import React from "react";
import {
  FaSlidersH,
  FaPercentage,
  FaShieldAlt,
  FaMapMarkerAlt,
  FaNotesMedical,
  FaEye,
  FaEyeSlash,
  FaTrashAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaPlusCircle,
  FaTag,
  FaExpand,
  FaCompress,
  FaVectorSquare
} from "react-icons/fa";
import MedAIPanel from "./MedAIPanel";

export default function SettingsPanel({
  selectedAnnotation,
  onUpdateAnnotation,
  annotations,
  onSelectAnnotation,
  onToggleVisibility,
  onDeleteAnnotation,
  cancerTypesMap,
  verificationStatus,
  setVerificationStatus,
  imageSrc,
  imageWidth,
  imageHeight,
  patientInfo,
  onMedSAMSegmentsDone,
  showBoundingBox = true,
  onToggleBoundingBox
}) {

  const safeAnnotations = Array.isArray(annotations) ? annotations : [];
  const cancerOptions = Object.keys(cancerTypesMap || {});

  const getProbabilityBadgeClass = (prob) => {
    if (prob >= 85) return "prob-high";
    if (prob >= 60) return "prob-medium";
    return "prob-low";
  };

  const calculateMaxRisk = () => {
    if (safeAnnotations.length === 0) return { label: "No Lesions Detected", color: "#10b981" };
    let hasMalignant = safeAnnotations.some((a) => a && (a.cancerType === "OSCC" || a.cancerType === "Reverse Smokers Palate"));
    let hasHighDysplasia = safeAnnotations.some((a) => a && (a.cancerType === "Erythroplakia" || a.cancerType === "Actinic Keratosis"));
    let hasPreCancerous = safeAnnotations.some((a) => a && (a.cancerType === "Leukoplakia" || a.cancerType === "OSMF" || a.cancerType === "Tobacco Pouch Keratosis"));
    let hasInflammatory = safeAnnotations.some((a) => a && (a.cancerType === "Lichen Planus" || a.cancerType === "Smokers Palate"));

    if (hasMalignant) return { label: "High Risk (Malignant / Palatal Dysplasia)", color: "#ef4444" };
    if (hasHighDysplasia) return { label: "High Risk Dysplasia (Pre-Malignant)", color: "#a855f7" };
    if (hasPreCancerous) return { label: "Moderate Pre-Cancerous Lesion", color: "#f59e0b" };
    if (hasInflammatory) return { label: "Low-to-Moderate Inflammatory", color: "#3b82f6" };
    return { label: "Benign / Non-Dysplastic", color: "#10b981" };
  };

  const riskInfo = calculateMaxRisk();

  // Doctor Boundary Extension / Contraction Handler
  const handleScaleBoundary = (factor) => {
    if (!selectedAnnotation || !selectedAnnotation.geometry) return;
    if (selectedAnnotation.type === "polygon" || selectedAnnotation.type === "freehand") {
      const pts = selectedAnnotation.geometry.points;
      if (!Array.isArray(pts) || pts.length === 0) return;
      const cx = pts.reduce((sum, p) => sum + p.x, 0) / pts.length;
      const cy = pts.reduce((sum, p) => sum + p.y, 0) / pts.length;
      const scaledPts = pts.map((p) => ({
        x: Math.round(cx + (p.x - cx) * factor),
        y: Math.round(cy + (p.y - cy) * factor)
      }));
      onUpdateAnnotation({ geometry: { ...selectedAnnotation.geometry, points: scaledPts } });
    } else if (selectedAnnotation.type === "rectangle") {
      const { x, y, width, height } = selectedAnnotation.geometry;
      const cx = x + width / 2;
      const cy = y + height / 2;
      const newW = Math.round(width * factor);
      const newH = Math.round(height * factor);
      onUpdateAnnotation({
        geometry: {
          x: Math.round(cx - newW / 2),
          y: Math.round(cy - newH / 2),
          width: newW,
          height: newH
        }
      });
    } else if (selectedAnnotation.type === "circle") {
      const { r } = selectedAnnotation.geometry;
      onUpdateAnnotation({
        geometry: { ...selectedAnnotation.geometry, r: Math.round(r * factor) }
      });
    }
  };

  // Insert a new point along the longest edge to allow extending lesion margin
  const handleAddVertexToPolygon = () => {
    if (!selectedAnnotation || (selectedAnnotation.type !== "polygon" && selectedAnnotation.type !== "freehand")) return;
    const pts = selectedAnnotation.geometry?.points || [];
    if (pts.length < 2) return;

    let maxDist = -1;
    let maxIdx = 0;
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (dist > maxDist) {
        maxDist = dist;
        maxIdx = i;
      }
    }

    const p1 = pts[maxIdx];
    const p2 = pts[(maxIdx + 1) % pts.length];
    const cx = pts.reduce((sum, p) => sum + p.x, 0) / pts.length;
    const cy = pts.reduce((sum, p) => sum + p.y, 0) / pts.length;
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const pushFactor = 1.15; // push outward by 15% to visually indicate extension point
    const newPoint = {
      x: Math.round(cx + (midX - cx) * pushFactor),
      y: Math.round(cy + (midY - cy) * pushFactor)
    };

    const newPoints = [...pts];
    newPoints.splice(maxIdx + 1, 0, newPoint);
    onUpdateAnnotation({ geometry: { ...selectedAnnotation.geometry, points: newPoints } });
  };

  return (
    <aside className="annotation-settings-panel">
      {/* PANEL HEADER */}
      <div className="settings-panel-header">
        <div className="header-title">
          <FaSlidersH className="header-icon" />
          <h3>Annotation & Diagnostics Panel</h3>
        </div>
        <span className="annotations-count-pill">
          {safeAnnotations.length} {safeAnnotations.length === 1 ? "Region" : "Regions"}
        </span>
      </div>

      {/* OVERALL RISK SUMMARY BADGE */}
      <div className="risk-summary-card" style={{ borderLeftColor: riskInfo.color }}>
        <div className="risk-header">
          <FaExclamationTriangle style={{ color: riskInfo.color }} />
          <span>Clinical Assessment: <strong>{riskInfo.label}</strong></span>
        </div>
        <div className="verification-toggle-row">
          <span>Doctor Status:</span>
          <button
            type="button"
            className={`status-btn ${verificationStatus === "Verified" ? "verified" : "draft"}`}
            onClick={() =>
              setVerificationStatus(verificationStatus === "Verified" ? "Pending" : "Verified")
            }
          >
            <FaCheckCircle />
            {verificationStatus === "Verified" ? "Verified by Doctor" : "Mark as Verified"}
          </button>
        </div>
      </div>

      {/* RIGHT PANEL CONTENT */}
      {selectedAnnotation ? (
        <div className="active-settings-section">
          <div className="section-title">
            <FaTag /> Selected Region Configuration ({selectedAnnotation.id})
          </div>

          {/* 1. CANCER DETECTED TYPE SELECTOR */}
          <div className="setting-control-group">
            <label htmlFor="cancerTypeSelect" className="control-label">
              <FaShieldAlt className="label-icon" /> Cancer / Lesion Type
            </label>
            <select
              id="cancerTypeSelect"
              className="control-select"
              value={selectedAnnotation.cancerType}
              onChange={(e) =>
                onUpdateAnnotation({
                  cancerType: e.target.value,
                  color: cancerTypesMap[e.target.value]?.color || "#ef4444"
                })
              }
            >
              {cancerOptions.map((type) => (
                <option key={type} value={type}>
                  {type} - {cancerTypesMap[type]?.description}
                </option>
              ))}
            </select>
            <div className="quick-type-chips">
              {cancerOptions.slice(0, 4).map((type) => (
                <button
                  type="button"
                  key={type}
                  className={`type-chip ${selectedAnnotation.cancerType === type ? "active" : ""}`}
                  style={{
                    borderColor: cancerTypesMap[type]?.color,
                    color: selectedAnnotation.cancerType === type ? "#fff" : cancerTypesMap[type]?.color,
                    backgroundColor: selectedAnnotation.cancerType === type ? cancerTypesMap[type]?.color : "transparent"
                  }}
                  onClick={() =>
                    onUpdateAnnotation({
                      cancerType: type,
                      color: cancerTypesMap[type]?.color || "#ef4444"
                    })
                  }
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* 2. PROBABILITY / CONFIDENCE SLIDER & GAUGES */}
          <div className="setting-control-group">
            <div className="label-with-value">
              <label htmlFor="probabilityRange" className="control-label">
                <FaPercentage className="label-icon" /> Probability / Confidence Score
              </label>
              <div className="probability-num-input-wrapper">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={selectedAnnotation.probability || 80}
                  onChange={(e) =>
                    onUpdateAnnotation({
                      probability: Math.min(100, Math.max(0, Number(e.target.value)))
                    })
                  }
                  className="probability-num-input"
                />
                <span className="unit">%</span>
              </div>
            </div>

            <input
              id="probabilityRange"
              type="range"
              min="0"
              max="100"
              value={selectedAnnotation.probability || 80}
              className="probability-slider"
              onChange={(e) =>
                onUpdateAnnotation({ probability: Number(e.target.value) })
              }
            />

            {/* VISUAL CONFIDENCE PROGRESS BAR */}
            <div className="confidence-meter-bg">
              <div
                className={`confidence-meter-fill ${getProbabilityBadgeClass(
                  selectedAnnotation.probability || 80
                )}`}
                style={{ width: `${selectedAnnotation.probability || 80}%` }}
              />
            </div>

            {/* QUICK PRESET BUTTONS */}
            <div className="quick-presets-row">
              <button
                type="button"
                className="preset-btn"
                onClick={() => onUpdateAnnotation({ probability: 35 })}
              >
                Low (35%)
              </button>
              <button
                type="button"
                className="preset-btn"
                onClick={() => onUpdateAnnotation({ probability: 65 })}
              >
                Moderate (65%)
              </button>
              <button
                type="button"
                className="preset-btn"
                onClick={() => onUpdateAnnotation({ probability: 85 })}
              >
                High (85%)
              </button>
              <button
                type="button"
                className="preset-btn"
                onClick={() => onUpdateAnnotation({ probability: 98 })}
              >
                Certain (98%)
              </button>
            </div>
          </div>

          {/* 3. SEVERITY GRADE */}
          <div className="setting-control-group">
            <label htmlFor="severitySelect" className="control-label">
              <FaExclamationTriangle className="label-icon" /> Dysplasia / Clinical Grade
            </label>
            <select
              id="severitySelect"
              className="control-select"
              value={selectedAnnotation.severity || "Mild Dysplasia"}
              onChange={(e) => onUpdateAnnotation({ severity: e.target.value })}
            >
              <option value="Mild Dysplasia">Grade I - Mild Dysplasia</option>
              <option value="Moderate Dysplasia">Grade II - Moderate Dysplasia</option>
              <option value="Severe Dysplasia / CIS">Grade III - Severe Dysplasia / Carcinoma In Situ</option>
              <option value="Invasive Carcinoma Stage I-II">Invasive Carcinoma (Stage I - II)</option>
              <option value="Invasive Carcinoma Stage III-IV">Invasive Carcinoma (Stage III - IV)</option>
              <option value="Benign / Non-Dysplastic">Benign / Non-Dysplastic</option>
            </select>
          </div>

          {/* 4. ANATOMICAL SITE */}
          <div className="setting-control-group">
            <label htmlFor="locationSelect" className="control-label">
              <FaMapMarkerAlt className="label-icon" /> Anatomical Location
            </label>
            <select
              id="locationSelect"
              className="control-select"
              value={selectedAnnotation.location || "Buccal Mucosa"}
              onChange={(e) => onUpdateAnnotation({ location: e.target.value })}
            >
              <option value="Buccal Mucosa">Buccal Mucosa (Check Lining)</option>
              <option value="Lateral Border of Tongue">Lateral Border of Tongue</option>
              <option value="Ventral Tongue">Ventral Surface of Tongue</option>
              <option value="Floor of Mouth">Floor of Mouth</option>
              <option value="Hard Palate">Hard Palate</option>
              <option value="Soft Palate / Uvula">Soft Palate / Uvula</option>
              <option value="Gingiva Upper/Lower">Gingiva (Gums)</option>
              <option value="Labial Mucosa">Labial Mucosa (Lips)</option>
            </select>
          </div>

          {/* 5. EXTEND & REFINE LESION BOUNDARY (DOCTOR TOOL) */}
          <div className="setting-control-group" style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
              <span style={{ fontSize: "12px", fontWeight: "700", color: "#1e3a8a", display: "flex", alignItems: "center", gap: "6px" }}>
                <FaExpand /> Extend &amp; Refine Boundary
              </span>
              {selectedAnnotation.aiGenerated && (
                <span style={{ fontSize: "10px", background: "#dbeafe", color: "#1d4ed8", padding: "2px 6px", borderRadius: "4px", fontWeight: "600" }}>
                  AI Auto-Detected
                </span>
              )}
            </div>
            <p style={{ fontSize: "11px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
              Doctor tools to extend or contract the AI lesion boundary coordinates around suspicious margins:
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}>
              <button
                type="button"
                className="preset-btn"
                style={{ background: "#eff6ff", borderColor: "#3b82f6", color: "#1d4ed8", fontWeight: "700", padding: "7px 6px", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}
                onClick={() => handleScaleBoundary(1.15)}
                title="Expand boundary outward by 15%"
              >
                <FaExpand /> Extend (+15%)
              </button>
              <button
                type="button"
                className="preset-btn"
                style={{ background: "#f8fafc", borderColor: "#cbd5e1", color: "#475569", padding: "7px 6px", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}
                onClick={() => handleScaleBoundary(0.85)}
                title="Contract boundary inward by 15%"
              >
                <FaCompress /> Contract (-15%)
              </button>
            </div>
            {(selectedAnnotation.type === "polygon" || selectedAnnotation.type === "freehand") && (
              <button
                type="button"
                className="preset-btn"
                style={{ width: "100%", background: "#f0fdf4", borderColor: "#22c55e", color: "#15803d", fontWeight: "700", padding: "7px 10px", marginBottom: "8px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                onClick={handleAddVertexToPolygon}
                title="Insert a new vertex point along the longest edge to pull & extend the margin"
              >
                <FaPlusCircle /> Add Point to Extend Margin
              </button>
            )}
            <div style={{ fontSize: "10.5px", color: "#0369a1", background: "#e0f2fe", padding: "6px 8px", borderRadius: "6px", display: "flex", gap: "5px", lineHeight: "1.4" }}>
              <span>💡</span>
              <span><strong>Interactive Canvas:</strong> You can also click &amp; drag any vertex point on the image directly to extend the lesion boundary, or double-click near an edge to add points.</span>
            </div>
          </div>

          {/* 6. DIAGNOSTIC OBSERVATIONS (SYSTEM / AI - DISABLED) */}
          <div className="setting-control-group">
            <label htmlFor="notesTextarea" className="control-label" style={{ color: "#64748b" }}>
              <FaNotesMedical className="label-icon" /> Diagnostic Observations (System / AI - Read Only)
            </label>
            <textarea
              id="notesTextarea"
              className="control-textarea"
              rows={2}
              disabled
              style={{
                background: "#f1f5f9",
                color: "#64748b",
                cursor: "not-allowed",
                borderColor: "#cbd5e1"
              }}
              value={selectedAnnotation.notes || "System Pre-Detection Observation"}
            />
          </div>

          {/* 6. DOCTOR OBSERVATION (EDITABLE BY DOCTOR) */}
          <div className="setting-control-group">
            <label htmlFor="doctorObservationTextarea" className="control-label" style={{ color: "#1e3a8a", fontWeight: "700" }}>
              <FaNotesMedical className="label-icon" /> Doctor Observation
            </label>
            <textarea
              id="doctorObservationTextarea"
              className="control-textarea"
              rows={3}
              placeholder="Enter doctor's clinical observation, lesion evaluation, biopsy recommendation..."
              value={selectedAnnotation.doctorObservation || ""}
              onChange={(e) => onUpdateAnnotation({ doctorObservation: e.target.value })}
              style={{ borderColor: "#3b82f6" }}
            />
          </div>
        </div>
      ) : (
        /* NO SELECTION INSTRUCTION BOX */
        <div className="no-selection-placeholder">
          <FaInfoCircle className="info-icon" />
          <p className="placeholder-title">No Active Annotation Selected</p>
          <p className="placeholder-desc">
            Click any region box on the image canvas or select an item from the list below to edit its cancer classification and probability rating.
          </p>
        </div>
      )}

      {/* ANNOTATIONS LIST & CARDS */}
      <div className="annotations-list-section">
        <div className="list-section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
          <span>Annotated Lesions ({safeAnnotations.filter(a => showBoundingBox || !(a.type === "rectangle" && a.aiGenerated)).length})</span>
          {onToggleBoundingBox && (
            <button
              type="button"
              onClick={onToggleBoundingBox}
              style={{
                background: showBoundingBox ? "#fff7ed" : "#f1f5f9",
                border: `1px solid ${showBoundingBox ? "#fdba74" : "#cbd5e1"}`,
                color: showBoundingBox ? "#c2410c" : "#64748b",
                borderRadius: "4px",
                padding: "2px 8px",
                fontSize: "11px",
                fontWeight: "600",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px"
              }}
              title="Toggle AI Bounding Box Rectangular Overlay on/off"
            >
              <FaVectorSquare />
              <span>ROI Box: {showBoundingBox ? "ON" : "OFF"}</span>
            </button>
          )}
        </div>

        {safeAnnotations.filter(a => showBoundingBox || !(a.type === "rectangle" && a.aiGenerated)).length === 0 ? (
          <div className="empty-list-notice">
            <FaPlusCircle className="empty-icon" />
            <span>No regions annotated yet. Use tools on top to draw bounding boxes or run AI Auto-Detect.</span>
          </div>
        ) : (
          <div className="annotations-cards-scroll">
            {safeAnnotations
              .filter(ann => showBoundingBox || !(ann.type === "rectangle" && ann.aiGenerated))
              .map((ann, idx) => {
              if (!ann) return null;
              const isSelected = selectedAnnotation && selectedAnnotation.id === ann.id;
              const color = ann.color || (cancerTypesMap && cancerTypesMap[ann.cancerType]?.color) || "#ef4444";
              return (
                <div
                  key={ann.id}
                  className={`annotation-item-card ${isSelected ? "selected" : ""}`}
                  onClick={() => onSelectAnnotation(ann.id)}
                >
                  <div className="card-top-row">
                    <div className="type-badge-group" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span className="color-indicator-dot" style={{ backgroundColor: color }} />
                      <span className="card-cancer-title">{ann.cancerType}</span>
                      <span
                        style={{
                          fontSize: "10px",
                          padding: "1px 6px",
                          borderRadius: "4px",
                          background: ann.type === "polygon" ? "#eff6ff" : (ann.type === "rectangle" && ann.aiGenerated) ? "#fff7ed" : "#f1f5f9",
                          color: ann.type === "polygon" ? "#1e40af" : (ann.type === "rectangle" && ann.aiGenerated) ? "#c2410c" : "#475569",
                          fontWeight: "700"
                        }}
                      >
                        {ann.type === "polygon" ? "Polygon Mask" : (ann.type === "rectangle" && ann.aiGenerated) ? "ROI Box" : ann.type}
                      </span>
                    </div>

                    <div className="card-actions">
                      <button
                        type="button"
                        className="card-icon-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleVisibility(ann.id);
                        }}
                        title={ann.visible !== false ? "Hide on canvas" : "Show on canvas"}
                      >
                        {ann.visible !== false ? <FaEye /> : <FaEyeSlash className="dimmed" />}
                      </button>
                      <button
                        type="button"
                        className="card-icon-btn delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteAnnotation(ann.id);
                        }}
                        title="Delete Annotation"
                      >
                        <FaTrashAlt />
                      </button>
                    </div>
                  </div>

                  <div className="card-details-row">
                    <span className={`prob-pill ${getProbabilityBadgeClass(ann.probability || 80)}`}>
                      {ann.probability || 80}% Confident
                    </span>
                    <span className="card-shape-type">{ann.type.toUpperCase()}</span>
                    <span className="card-location-tag">{ann.location || "Buccal"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MedSAM & MedGemma AI INTEGRATION PANEL */}
      <MedAIPanel
        imageSrc={imageSrc}
        imageWidth={imageWidth || 800}
        imageHeight={imageHeight || 600}
        patientInfo={patientInfo || {}}
        annotations={annotations || []}
        onMedSAMSegmentsDone={onMedSAMSegmentsDone}
      />
    </aside>
  );
}
