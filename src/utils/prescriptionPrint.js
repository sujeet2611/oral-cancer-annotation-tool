import gmchLogo from "../assets/images/gmch_logo.png";
import { cleanPatientName, sanitizeAnnotations } from "./patientStorage";
import { generateClinicalReport } from "./deepNetEngine";

const LESION_COLOR_FALLBACK = {
  OSCC: "#ef4444",
  Leukoplakia: "#f59e0b",
  Erythroplakia: "#a855f7",
  OSMF: "#eab308",
  "Lichen Planus": "#3b82f6",
  "Aphthous Ulcer": "#10b981",
  "Normal Mucosa": "#64748b"
};

const escapeHtml = (value) => {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const formatDateDMY = (value) => {
  if (!value) return "—";
  const str = String(value).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const slashMatch = str.match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
  if (slashMatch) {
    return `${slashMatch[3]}/${slashMatch[2]}/${slashMatch[1]}`;
  }
  return str;
};

const formatEmbeddedDatesDMY = (text) => {
  if (!text) return "";
  return String(text).replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, "$3/$2/$1");
};

const loadImageElement = (src) =>
  new Promise((resolve, reject) => {
    if (!src) {
      reject(new Error("Missing image source"));
      return;
    }
    const img = new Image();
    if (typeof src === "string" && /^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

/**
 * Convert an asset URL into an inline PNG data URL so the isolated print iframe
 * always renders images synchronously without race conditions.
 */
const assetToDataUrl = async (src) => {
  try {
    if (!src) return "";
    if (typeof src === "string" && src.startsWith("data:")) return src;
    const img = await loadImageElement(src);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width || 120;
    canvas.height = img.naturalHeight || img.height || 120;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/png");
  } catch {
    return typeof src === "string" ? src : "";
  }
};

/**
 * Detect solid black / dark-navy (#0f172a) letterbox bands on image edges
 * so printed images never show a black default backdrop.
 */
const detectLetterboxBounds = (ctx, w, h) => {
  try {
    const data = ctx.getImageData(0, 0, w, h).data;
    const isRowDark = (y) => {
      for (let x = 0; x < w; x += 4) {
        const idx = (y * w + x) * 4;
        if (data[idx] > 35 || data[idx + 1] > 42 || data[idx + 2] > 60) return false;
      }
      return true;
    };
    const isColDark = (x, top, bottom) => {
      for (let y = top; y <= bottom; y += 4) {
        const idx = (y * w + x) * 4;
        if (data[idx] > 35 || data[idx + 1] > 42 || data[idx + 2] > 60) return false;
      }
      return true;
    };

    let top = 0;
    let bottom = h - 1;
    while (top < bottom - 40 && isRowDark(top)) top++;
    while (bottom > top + 40 && isRowDark(bottom)) bottom--;

    let left = 0;
    let right = w - 1;
    while (left < right - 40 && isColDark(left, top, bottom)) left++;
    while (right > left + 40 && isColDark(right, top, bottom)) right--;

    const cropW = right - left + 1;
    const cropH = bottom - top + 1;
    if (cropW < w * 0.25 || cropH < h * 0.25) {
      return { x: 0, y: 0, width: w, height: h };
    }
    return { x: left, y: top, width: cropW, height: cropH };
  } catch {
    return { x: 0, y: 0, width: w, height: h };
  }
};

const drawTagBadge = (ctx, x, y, text, bgColor, scaleFactor) => {
  const fontSize = Math.max(12, Math.round(13 * scaleFactor));
  ctx.font = `700 ${fontSize}px Arial, sans-serif`;
  const padX = Math.round(7 * scaleFactor);
  const padY = Math.round(4 * scaleFactor);
  const textW = ctx.measureText(text).width;
  const boxW = textW + padX * 2;
  const boxH = fontSize + padY * 2;

  const clampedX = Math.max(2, Math.min(ctx.canvas.width - boxW - 2, x));
  const clampedY = y - boxH - 4 >= 2 ? y - boxH - 4 : Math.min(ctx.canvas.height - boxH - 2, y + 4);

  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(clampedX, clampedY, boxW, boxH, 4 * scaleFactor);
  } else {
    ctx.rect(clampedX, clampedY, boxW, boxH);
  }
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(text, clampedX + padX, clampedY + boxH / 2);
  ctx.restore();
};

/**
 * Render the patient's clinical image with all visible annotations overlaid
 * into a cropped (black-padding-free) inline PNG data URL.
 */
export const renderAnnotatedPatientImage = async (imageSrc, rawAnnotations = []) => {
  if (!imageSrc) return "";
  try {
    const img = await loadImageElement(imageSrc);
    const w = img.naturalWidth || img.width || 800;
    const h = img.naturalHeight || img.height || 600;

    const fullCanvas = document.createElement("canvas");
    fullCanvas.width = w;
    fullCanvas.height = h;
    const fullCtx = fullCanvas.getContext("2d");
    fullCtx.drawImage(img, 0, 0, w, h);

    const crop = detectLetterboxBounds(fullCtx, w, h);
    const canvas = document.createElement("canvas");
    canvas.width = crop.width;
    canvas.height = crop.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(fullCanvas, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);

    const anns = sanitizeAnnotations(rawAnnotations).filter((a) => a && a.visible !== false);
    const scaleFactor = Math.max(0.85, Math.min(2.2, Math.max(crop.width, crop.height) / 650));
    const lineWidth = Math.max(2.5, Math.round(3 * scaleFactor));
    const ox = crop.x;
    const oy = crop.y;

    anns.forEach((ann) => {
      const color = ann.color || LESION_COLOR_FALLBACK[ann.cancerType] || "#ef4444";
      const geom = ann.geometry || {};
      const tag = `${ann.cancerType || "Lesion"} (${Math.round(ann.probability || 90)}%)`;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;

      if ((ann.type === "polygon" || ann.type === "lasso") && Array.isArray(geom.points) && geom.points.length >= 2) {
        ctx.beginPath();
        geom.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x - ox, pt.y - oy);
          else ctx.lineTo(pt.x - ox, pt.y - oy);
        });
        ctx.closePath();
        ctx.fillStyle = `${color}30`;
        ctx.fill();
        ctx.stroke();

        const minY = Math.min(...geom.points.map((p) => p.y - oy));
        const minX = Math.min(...geom.points.map((p) => p.x - ox));
        drawTagBadge(ctx, minX, minY, tag, color, scaleFactor);
      } else if (ann.type === "rectangle" && typeof geom.x === "number" && typeof geom.y === "number") {
        const rw = geom.width || 100;
        const rh = geom.height || 100;
        ctx.setLineDash([8 * scaleFactor, 5 * scaleFactor]);
        ctx.fillStyle = `${color}1A`;
        ctx.fillRect(geom.x - ox, geom.y - oy, rw, rh);
        ctx.strokeRect(geom.x - ox, geom.y - oy, rw, rh);
        drawTagBadge(ctx, geom.x - ox, geom.y - oy, `ROI: ${tag}`, color, scaleFactor);
      } else if (ann.type === "circle") {
        const cx = typeof geom.cx === "number" ? geom.cx : geom.x;
        const cy = typeof geom.cy === "number" ? geom.cy : geom.y;
        const r = typeof geom.r === "number" ? geom.r : geom.radius;
        if (typeof cx === "number" && typeof cy === "number" && typeof r === "number") {
          ctx.beginPath();
          ctx.arc(cx - ox, cy - oy, r, 0, Math.PI * 2);
          ctx.fillStyle = `${color}28`;
          ctx.fill();
          ctx.stroke();
          drawTagBadge(ctx, cx - ox - r, cy - oy - r, tag, color, scaleFactor);
        }
      } else if (ann.type === "point" && typeof geom.x === "number" && typeof geom.y === "number") {
        const pr = Math.max(5, 6 * scaleFactor);
        ctx.beginPath();
        ctx.arc(geom.x - ox, geom.y - oy, pr, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(1.5, 2 * scaleFactor);
        ctx.stroke();
        drawTagBadge(ctx, geom.x - ox + pr, geom.y - oy, tag, color, scaleFactor);
      }
      ctx.restore();
    });

    return canvas.toDataURL("image/png");
  } catch {
    return imageSrc;
  }
};

/**
 * Build standalone printable HTML for a GMCH hospital prescription sheet:
 * Top Header (Doctor Details Top-Left | Centered GMCH Logo & Heading | Rx Meta)
 * -> Patient Details -> Patient History -> Diagnosis -> Laboratory Tests
 * -> Medicines -> Small Annotated Image -> Doctor Observation -> Hospital Footer.
 */
export const buildPrescriptionPrintHtml = ({
  prescription = {},
  patient = null,
  doctorDetails = {},
  consultations = [],
  reports = [],
  labTests = [],
  logoDataUrl = "",
  annotatedImageUrl = ""
}) => {
  const safeAnns = sanitizeAnnotations(patient?.annotations || []);
  const doctorName = prescription.doctor || doctorDetails.name || "Attending Clinician";
  const doctorDepartment = "Oral Health";
  const doctorPhone = doctorDetails.phone || "+91-172-2665253";

  const consultationList = Array.isArray(consultations) ? consultations : [];
  const reportList = Array.isArray(reports) ? reports : [];
  const labTestList = Array.isArray(labTests) ? labTests : [];

  const doctorObsList = [
    ...new Set(
      safeAnns
        .map((a) => (a && a.doctorObservation ? String(a.doctorObservation).trim() : ""))
        .filter(Boolean)
    )
  ];
  consultationList.forEach((c) => {
    if (c?.notes && String(c.notes).trim()) {
      doctorObsList.push(String(c.notes).trim());
    }
  });
  if (prescription?.notes && String(prescription.notes).trim()) {
    doctorObsList.push(String(prescription.notes).trim());
  }
  const combinedDoctorObservation = [...new Set(doctorObsList)].join("\n");

  const patientInfo = {
    id: patient?.id || prescription.patientId || "N/A",
    name: cleanPatientName(patient?.name) || prescription.patientName || prescription.patientId || "Patient",
    ageSex:
      patient?.ageSex ||
      (patient?.age || patient?.gender
        ? `${patient?.age || "-"}${patient?.gender ? ` / ${patient.gender}` : ""}`
        : "N/A"),
    riskCategory: patient?.riskCategory || reportList[0]?.riskCategory || "Not Assessed",
    imagingModality: patient?.imagingModality || reportList[0]?.imagingModality || "wle",
    date: prescription.date || patient?.examDate || patient?.date || new Date().toISOString().slice(0, 10)
  };

  // Build Clinical & AI Diagnosis summary
  let clinicalPrediction = null;
  if (safeAnns.length > 0) {
    clinicalPrediction = generateClinicalReport({
      patientInfo,
      annotations: safeAnns,
      imageSrc: patient?.imageSrc || "",
      doctorObservation: combinedDoctorObservation
    });
  } else if (patient?.cancerType || reportList.length > 0) {
    const topRep = reportList[0];
    clinicalPrediction = generateClinicalReport({
      patientInfo,
      annotations: [
        {
          cancerType: topRep?.cancerType || patient?.cancerType || "Normal Mucosa",
          probability: Number(topRep?.confidence || patient?.aiConfidence || 85),
          severity: topRep?.findings || "Clinical Assessment",
          location: "Oral Cavity",
          aiGenerated: true
        }
      ],
      imageSrc: "",
      doctorObservation: combinedDoctorObservation
    });
  }

  const primaryDiagText = clinicalPrediction
    ? (clinicalPrediction.primary_diagnosis || "").includes(`(${clinicalPrediction.primaryType})`)
      ? clinicalPrediction.primary_diagnosis
      : `${clinicalPrediction.primary_diagnosis} (${clinicalPrediction.primaryType})`
    : "";

  const consultationDiagnosis = consultationList
    .map((c) => c?.diagnosis)
    .filter(Boolean)
    .join("; ");

  const hasDiagnosisData = Boolean(clinicalPrediction || consultationDiagnosis);

  const primaryLesion = clinicalPrediction?.primaryLesion || safeAnns[0] || {};
  const diagLine1Parts = [
    primaryDiagText ? `<strong>Primary Diagnosis:</strong> ${escapeHtml(primaryDiagText)}` : "",
    consultationDiagnosis ? `<strong>Clinical Diagnosis:</strong> ${escapeHtml(consultationDiagnosis)}` : ""
  ].filter(Boolean);

  const uniqueFindingSummary = [...new Set(
    safeAnns.map((a) => `${a.cancerType || "Lesion"} (${Math.round(a.probability || 85)}%) at ${a.location || a.anatomicalSite || "Oral Cavity"}`)
  )].slice(0, 2).join("; ");

  const diagLine2Parts = [
    clinicalPrediction?.urgency ? `<strong>Urgency:</strong> ${escapeHtml(clinicalPrediction.urgency)}` : "",
    uniqueFindingSummary
      ? `<strong>Findings:</strong> ${escapeHtml(uniqueFindingSummary)}`
      : primaryLesion?.severity
        ? `<strong>Grade:</strong> ${escapeHtml(primaryLesion.severity)}`
        : ""
  ].filter(Boolean);

  // Build Patient History block (previous consultations, reports, habits/complaints)
  const historyEntries = [];
  if (patient?.tobacco) {
    historyEntries.push({
      label: "Habit / Tobacco History",
      detail: patient.tobacco
    });
  }
  if (patient?.symptoms || patient?.symptom) {
    historyEntries.push({
      label: "Presenting Oral Symptoms",
      detail: patient.symptoms || patient.symptom
    });
  }
  consultationList.forEach((c) => {
    const parts = [
      c.date ? `Date: ${c.date}` : "",
      c.chiefComplaint ? `Complaint: ${c.chiefComplaint}` : "",
      c.diagnosis ? `Diagnosis: ${c.diagnosis}` : "",
      c.followUpDate ? `Follow-up: ${c.followUpDate}` : ""
    ].filter(Boolean);
    if (parts.length > 0) {
      historyEntries.push({
        label: `Consultation (${c.doctor || "Clinician"})`,
        detail: parts.join(" | ")
      });
    }
  });
  reportList.forEach((r) => {
    const detail = [r.type, r.summary || r.findings].filter(Boolean).join(" — ");
    if (detail) {
      historyEntries.push({
        label: `Prior Report (${r.id || "Record"})`,
        detail
      });
    }
  });

  const historyHtml = historyEntries.length > 0
    ? `<ul class="history-list">${historyEntries
        .map((item) => `<li><strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.detail)}</li>`)
        .join("")}</ul>`
    : `<p class="muted-empty">No prior clinical history recorded for this patient.</p>`;

  // Build Laboratory Tests table
  const labTestsHtml = labTestList.length > 0
    ? `<table class="data-table">
        <thead>
          <tr>
            <th>Test ID</th>
            <th>Test Name</th>
            <th>Status</th>
            <th>Requested Date</th>
            <th>Result / Findings</th>
          </tr>
        </thead>
        <tbody>
          ${labTestList
            .map((lt) => {
              const rawResult = String(lt.result || "").trim();
              const hasResult = Boolean(rawResult) && !/^(n\/?a|none|null|-|—)$/i.test(rawResult);
              const rawResultDate = String(lt.resultDate || "").trim();
              const hasResultDate = Boolean(rawResultDate) && !/^(n\/?a|none|null|-|—)$/i.test(rawResultDate);
              const resultDisplay = hasResult
                ? `${formatEmbeddedDatesDMY(rawResult)}${hasResultDate ? ` (${formatDateDMY(rawResultDate)})` : ""}`
                : "";
              return `
              <tr>
                <td>${escapeHtml(lt.id || "—")}</td>
                <td><strong>${escapeHtml(lt.testType || "Lab Test")}</strong></td>
                <td>${escapeHtml(lt.status || "Pending")}</td>
                <td>${escapeHtml(formatDateDMY(lt.requestedDate))}</td>
                <td>${escapeHtml(resultDisplay)}</td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>`
    : `<p class="muted-empty">No laboratory tests ordered for this patient.</p>`;

  // Build Medicines list
  const medsRaw = (prescription.medications || "").trim();
  const medsItems = medsRaw
    ? medsRaw
        .split(/\r?\n|;/)
        .map((line) => line.trim())
        .filter(Boolean)
    : [];
  const medsHtml = medsItems.length > 0
    ? `<ol class="rx-list">${medsItems.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}</ol>`
    : `<p class="muted-empty">No medicines prescribed by doctor.</p>`;

  const contactInfo = patient?.contact || patient?.phone || "N/A";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>GMCH Prescription - ${escapeHtml(prescription.id || patientInfo.id)}</title>
  <style>
    @page { size: A4; margin: 7mm 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Segoe UI", Arial, Helvetica, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 12.5px;
      line-height: 1.4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto;
    }
    /* TOP HEADER: Doctor Details Left | Centered GMCH Logo & Heading | Rx Meta Right */
    .gmch-header {
      display: grid;
      grid-template-columns: 195px 1fr 175px;
      align-items: start;
      gap: 10px;
      border-bottom: 2px solid #0b4f8a;
      padding-bottom: 6px;
      margin-bottom: 7px;
    }
    .doctor-top-left {
      text-align: left;
      font-size: 11.5px;
      line-height: 1.35;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-left: 3px solid #0b4f8a;
      border-radius: 5px;
      padding: 5px 8px;
    }
    .doctor-top-left .doc-name {
      font-size: 13px;
      font-weight: 800;
      color: #0b4f8a;
      margin-bottom: 2px;
    }
    .doctor-top-left div {
      color: #334155;
    }
    .gmch-center-brand {
      text-align: center;
    }
    .gmch-header-logo {
      width: 48px;
      height: 48px;
      object-fit: contain;
      display: block;
      margin: 0 auto 3px;
    }
    .gmch-center-brand h1 {
      margin: 0;
      font-size: 15.5px;
      font-weight: 800;
      color: #0b4f8a;
      letter-spacing: 0.25px;
      text-transform: uppercase;
      line-height: 1.22;
    }
    .gmch-center-brand .dept {
      margin: 2px 0 0;
      font-size: 11.5px;
      font-weight: 600;
      color: #334155;
    }
    .gmch-center-brand .doc-title {
      display: inline-block;
      margin-top: 4px;
      padding: 2px 11px;
      background: #e8f1f9;
      color: #0b4f8a;
      border: 1px solid #bfdbfe;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.45px;
      text-transform: uppercase;
    }
    .rx-meta-right {
      text-align: right;
      font-size: 11.5px;
      color: #334155;
      line-height: 1.42;
      padding-top: 2px;
    }
    .rx-meta-right strong {
      color: #0f172a;
    }
    .section {
      margin-bottom: 6px;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      overflow: hidden;
      break-inside: avoid;
    }
    .section-title {
      background: #f1f5f9;
      color: #0b4f8a;
      font-size: 11.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      padding: 4px 9px;
      border-bottom: 1px solid #cbd5e1;
    }
    .section-body {
      padding: 5px 9px;
    }
    .patient-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 3px 14px;
      font-size: 12px;
    }
    .field-label {
      font-weight: 700;
      color: #334155;
    }
    .history-list {
      margin: 0;
      padding-left: 16px;
      font-size: 12px;
    }
    .history-list li {
      margin-bottom: 2px;
    }
    .diag-two-lines {
      display: flex;
      flex-direction: column;
      gap: 3px;
      font-size: 12px;
    }
    .diag-line {
      line-height: 1.35;
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    .data-table th, .data-table td {
      border: 1px solid #cbd5e1;
      padding: 3.5px 6px;
      text-align: left;
    }
    .data-table th {
      background: #f8fafc;
      color: #1e293b;
      font-weight: 700;
    }
    .rx-box {
      border-color: #0b4f8a;
    }
    .rx-box .section-title {
      background: #0b4f8a;
      color: #ffffff;
    }
    .rx-symbol {
      font-size: 14.5px;
      font-weight: 800;
      margin-right: 4px;
    }
    .rx-list {
      margin: 0;
      padding-left: 18px;
      font-size: 12.5px;
      font-weight: 600;
    }
    .rx-list li {
      margin-bottom: 2px;
    }
    /* Small Annotated Image (Left) + Doctor Observation (Right) — NO black default background */
    .image-obs-row {
      display: flex;
      align-items: stretch;
      gap: 14px;
      background: #ffffff;
    }
    .small-image-box {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #ffffff;
    }
    .small-image-box img {
      max-width: 165px;
      max-height: 120px;
      width: auto;
      height: auto;
      object-fit: contain;
      display: block;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      background: #ffffff;
    }
    .obs-right-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border-left: 1px solid #e2e8f0;
      padding-left: 12px;
    }
    .obs-box {
      white-space: pre-wrap;
      font-size: 12.5px;
      color: #0f172a;
    }
    .muted-empty {
      margin: 0;
      color: #64748b;
      font-style: italic;
      font-size: 12px;
    }
    .sign-row {
      display: flex;
      justify-content: flex-end;
      margin-top: 5px;
    }
    .sign-block {
      text-align: right;
      font-size: 11.5px;
    }
    .sign-line {
      width: 180px;
      border-top: 1px solid #334155;
      margin: 12px 0 3px auto;
    }
    .hospital-footer {
      margin-top: 7px;
      padding: 6px 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-top: 2px solid #0b4f8a;
      border-radius: 5px;
      text-align: center;
      font-size: 11px;
      color: #334155;
      break-inside: avoid;
    }
    .hospital-footer .footer-main {
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 2px;
    }
    .hospital-footer .footer-hours {
      color: #0b4f8a;
      font-weight: 600;
      margin-bottom: 2px;
    }
    .hospital-footer .disclaimer {
      color: #64748b;
      font-size: 10.5px;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <!-- 1. HOSPITAL HEADER: Doctor Details Top-Left | Centered GMCH Logo & Heading | Rx Info Right -->
    <header class="gmch-header">
      <div class="doctor-top-left">
        <div class="doc-name">${escapeHtml(doctorName)}</div>
        <div><span class="field-label">Dept:</span> ${escapeHtml(doctorDepartment)}</div>
        <div><span class="field-label">Phone:</span> ${escapeHtml(doctorPhone)}</div>
        ${doctorDetails.email ? `<div><span class="field-label">Email:</span> ${escapeHtml(doctorDetails.email)}</div>` : ""}
      </div>

      <div class="gmch-center-brand">
        ${logoDataUrl ? `<img class="gmch-header-logo" src="${logoDataUrl}" alt="GMCH Chandigarh Logo" />` : ""}
        <h1>Government Medical College &amp; Hospital (GMCH), Chandigarh</h1>
        <p class="dept">Department of Oral Health &bull; Oral Cancer Screening Unit</p>
        <div class="doc-title">Outpatient Clinical Prescription</div>
      </div>

      <div class="rx-meta-right">
        <div><strong>Rx ID:</strong> ${escapeHtml(prescription.id || "N/A")}</div>
        <div><strong>Date:</strong> ${escapeHtml(patientInfo.date)}</div>
        <div><strong>Patient ID:</strong> ${escapeHtml(patientInfo.id)}</div>
      </div>
    </header>

    <!-- 2. PATIENT DETAILS -->
    <section class="section">
      <div class="section-title">Patient Details</div>
      <div class="section-body">
        <div class="patient-grid">
          <div><span class="field-label">Patient Name:</span> ${escapeHtml(patientInfo.name)}</div>
          <div><span class="field-label">Patient ID:</span> ${escapeHtml(patientInfo.id)}</div>
          <div><span class="field-label">Age / Sex:</span> ${escapeHtml(patientInfo.ageSex)}</div>
          <div><span class="field-label">Contact:</span> ${escapeHtml(contactInfo)}</div>
          <div><span class="field-label">Clinical Risk:</span> ${escapeHtml(patientInfo.riskCategory)}</div>
          <div><span class="field-label">Modality:</span> ${patientInfo.imagingModality === "uvled" ? "UV-LED Autofluorescence" : "White-Light Examination (WLE)"}</div>
        </div>
      </div>
    </section>

    <!-- 3. PATIENT HISTORY (IF ANY) -->
    <section class="section">
      <div class="section-title">Patient Clinical History</div>
      <div class="section-body">
        ${historyHtml}
      </div>
    </section>

    <!-- 4. DIAGNOSIS (2 LINES) -->
    <section class="section">
      <div class="section-title">Diagnosis</div>
      <div class="section-body">
        ${
          hasDiagnosisData
            ? `
            <div class="diag-two-lines">
              <div class="diag-line">${diagLine1Parts.join(" &nbsp;|&nbsp; ")}</div>
              ${diagLine2Parts.length > 0 ? `<div class="diag-line">${diagLine2Parts.join(" &nbsp;|&nbsp; ")}</div>` : ""}
            </div>`
            : `<p class="muted-empty">No clinical or AI diagnosis recorded yet.</p>`
        }
      </div>
    </section>

    <!-- 5. LABORATORY TESTS -->
    <section class="section">
      <div class="section-title">Laboratory Tests</div>
      <div class="section-body">
        ${labTestsHtml}
      </div>
    </section>

    <!-- 6. MEDICINES PRESCRIBED BY DOCTOR -->
    <section class="section rx-box">
      <div class="section-title"><span class="rx-symbol">&#8478;</span> Medicines</div>
      <div class="section-body">
        ${medsHtml}
      </div>
    </section>

    <!-- 7. SMALL ANNOTATED IMAGE (LEFT) + DOCTOR OBSERVATION (RIGHT) -->
    <section class="section">
      <div class="section-title">Annotated Clinical Image &amp; Doctor Observation</div>
      <div class="section-body">
        <div class="image-obs-row">
          <div class="small-image-box">
            ${
              annotatedImageUrl
                ? `<img src="${annotatedImageUrl}" alt="Annotated Oral Cavity Image" />`
                : `<p class="muted-empty">No clinical image available.</p>`
            }
          </div>
          <div class="obs-right-col">
            <div class="obs-box">${
              combinedDoctorObservation
                ? escapeHtml(combinedDoctorObservation)
                : '<span class="muted-empty">No additional clinical observation recorded by doctor.</span>'
            }</div>
            <div class="sign-row">
              <div class="sign-block">
                <div class="sign-line"></div>
                <strong>${escapeHtml(doctorName)}</strong> &bull; Department of Oral Health<br />
                <span>GMCH Chandigarh</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 9. HOSPITAL FOOTER (ADDRESS & VISITING HOURS) -->
    <footer class="hospital-footer">
      <div class="footer-main">
        Government Medical College &amp; Hospital (GMCH), Sector 32, Chandigarh &ndash; 160030, India
      </div>
      <div class="footer-hours">
        OPD Visiting Hours: Monday &ndash; Saturday, 09:00 AM &ndash; 02:00 PM | Emergency Services: 24&times;7 | Helpline: +91-172-2665253 | gmch.gov.in
      </div>
      <div class="disclaimer">
        DISCLAIMER: Screening assessment fields are AI-assisted. Clinical decision support only. Final diagnosis and prescription are issued by the attending GMCH physician.
      </div>
    </footer>
  </div>
</body>
</html>`;
};

/**
 * Render annotated image + GMCH letterhead prescription and trigger the browser print dialog
 * via an offscreen iframe (no popup blocker issues).
 */
export const printPrescriptionDocument = async ({
  prescription,
  patient = null,
  doctorDetails = {},
  consultations = [],
  reports = [],
  labTests = []
}) => {
  const [logoDataUrl, annotatedImageUrl] = await Promise.all([
    assetToDataUrl(gmchLogo),
    renderAnnotatedPatientImage(patient?.imageSrc || "", patient?.annotations || [])
  ]);

  const html = buildPrescriptionPrintHtml({
    prescription,
    patient,
    doctorDetails,
    consultations,
    reports,
    labTests,
    logoDataUrl,
    annotatedImageUrl
  });

  return new Promise((resolve) => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    iframe.setAttribute("aria-hidden", "true");
    document.body.appendChild(iframe);

    const cleanup = () => {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    };

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      cleanup();
      resolve(false);
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.onafterprint = cleanup;
        iframe.contentWindow.print();
      } finally {
        setTimeout(cleanup, 60000);
        resolve(true);
      }
    };

    const imgs = Array.from(doc.images || []);
    if (imgs.length === 0) {
      setTimeout(triggerPrint, 80);
      return;
    }

    let settled = false;
    const doneOnce = () => {
      if (settled) return;
      settled = true;
      setTimeout(triggerPrint, 80);
    };

    Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((res) => {
              img.onload = res;
              img.onerror = res;
            })
      )
    ).then(doneOnce);

    setTimeout(doneOnce, 1500);
  });
};
