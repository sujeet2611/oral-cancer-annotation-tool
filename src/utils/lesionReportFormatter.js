/**
 * Shared formatting helpers for lesion descriptions and PDF report notes
 * across Data Annotation, Oral Screening, and AI inference engines.
 */

export const cleanLesionSeverity = (severity) => {
  if (!severity) return "Lesion";
  return String(severity)
    .replace(/^FVL\s*[—–-]?\s*/i, "")
    .trim();
};

export const cleanLesionLocation = (location) => {
  if (!location) return "Oral Cavity";
  return String(location)
    .replace(/\s*\(UV\)\s*$/i, "")
    .trim();
};

export const isUvFvlAnnotation = (ann = {}) => {
  if (!ann || typeof ann !== "object") return false;
  if (ann.imagingModality === "uvled") return true;
  const combined = [ann.notes, ann.severity, ann.location].filter(Boolean).join(" ");
  return /UV-LED|FVL|\(UV\)/i.test(combined);
};

/**
 * Produce concise, clinician-friendly lesion report notes without raw model
 * prefixes (e.g., "DeepNet v2.4 UV-LED Branch: ... | FVL Area: 6.0%").
 */
export const formatLesionReportNote = (ann = {}) => {
  const cancerType = ann.cancerType || ann.label || "Lesion";
  const confidence = Math.round(ann.probability ?? ann.confidence ?? 85);
  const severity = cleanLesionSeverity(ann.severity || "Lesion");
  const location = cleanLesionLocation(ann.location || ann.anatomicalSite || "Oral Cavity");
  const rawNotes = String(ann.notes || "").trim();

  const looksLikeAiNote =
    Boolean(ann.aiGenerated) ||
    /DeepNet\s*v|Grad-CAM|UV-LED|FVL\s+Region\s+of\s+Interest|Bounding\s+Box\s+ROI|via\s+Fluorescence\s+Visualization\s+Loss/i.test(
      rawNotes
    );

  if (!looksLikeAiNote) {
    return rawNotes;
  }

  if (cancerType === "Normal Mucosa") {
    return `Normal oral mucosa detected with ${confidence}% confidence. Healthy epithelial architecture at ${location}.`;
  }

  if (isUvFvlAnnotation(ann)) {
    return `${cancerType} detected with ${confidence}% confidence. 16-point FVL boundary contour — ${severity} at ${location}.`;
  }

  return `${cancerType} detected with ${confidence}% confidence. 16-point anatomical boundary — ${severity} at ${location}.`;
};
