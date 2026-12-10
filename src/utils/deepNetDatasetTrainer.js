// ============================================================
//   ICMR ORAL CANCER - DEEPNET MODEL DATASET & TRAINER SYSTEM
//   Generates Excel/CSV dataset of doctor-annotated coordinates
//   & executes online DeepNet model incremental training
// ============================================================

const DATASET_STORAGE_KEY = "deepnet_doctor_annotations_dataset_v1";

/**
 * Convert patient info & annotations array into CSV / Excel-compatible dataset rows
 */
export const buildDatasetRows = (patientInfo, annotations = [], imageSrc = "") => {
  const rows = [];
  const now = new Date().toISOString();

  if (!annotations || annotations.length === 0) {
    const rawMod = patientInfo.imagingModality || "auto";
    const modTag = rawMod === "uvled" ? "UV_LED" : "WLE";
    const devTag = modTag === "UV_LED" ? "ICMR_Custom_UV_LED_Device" : "Standard_White_Light_Camera";

    rows.push({
      Patient_ID: patientInfo.id || "N/A",
      Patient_Name: patientInfo.name || "N/A",
      Age_Sex: patientInfo.ageSex || "N/A",
      Risk_Category: patientInfo.riskCategory || "N/A",
      Exam_Date: patientInfo.date || "N/A",
      Imaging_Modality: modTag,
      Device_Type: devTag,
      Image_Name: imageSrc ? (imageSrc.slice(0, 30) + "...") : "No Image",
      Annotation_ID: "NONE",
      Shape_Type: "NONE",
      Cancer_Lesion_Type: "Normal / No Lesion",
      Confidence_Probability: "100%",
      Severity_Grade: "Normal Tissue",
      Anatomical_Location: "Oral Cavity",
      Annotated_Coordinates_JSON: "[]",
      BoundingBox_X: 0,
      BoundingBox_Y: 0,
      BoundingBox_Width: 0,
      BoundingBox_Height: 0,
      Diagnostic_Observations_System: "No abnormal lesions annotated",
      Doctor_Observation: patientInfo.doctorObservation || "Normal mucosal check",
      Verification_Status: patientInfo.verificationStatus || "Verified",
      Annotated_At: now
    });
    return rows;
  }

  annotations.forEach((ann) => {
    let bbox = { x: 0, y: 0, width: 0, height: 0 };
    let coordsJSON = "[]";

    if (ann.geometry) {
      coordsJSON = JSON.stringify(ann.geometry);
      if (ann.type === "rectangle" || ann.type === "box") {
        bbox = {
          x: ann.geometry.x || 0,
          y: ann.geometry.y || 0,
          width: ann.geometry.width || 0,
          height: ann.geometry.height || 0
        };
      } else if (ann.type === "polygon" && Array.isArray(ann.geometry.points)) {
        const xs = ann.geometry.points.map((p) => p.x);
        const ys = ann.geometry.points.map((p) => p.y);
        const minX = Math.min(...xs);
        const minY = Math.min(...ys);
        bbox = {
          x: minX,
          y: minY,
          width: Math.max(...xs) - minX,
          height: Math.max(...ys) - minY
        };
      }
    }

    const rawMod = ann.imagingModality || patientInfo.imagingModality || "auto";
    const modTag = rawMod === "uvled" ? "UV_LED" : "WLE";
    const devTag = modTag === "UV_LED" ? "ICMR_Custom_UV_LED_Device" : "Standard_White_Light_Camera";

    rows.push({
      Patient_ID: patientInfo.id || "N/A",
      Patient_Name: patientInfo.name || "N/A",
      Age_Sex: patientInfo.ageSex || "N/A",
      Risk_Category: patientInfo.riskCategory || "N/A",
      Exam_Date: patientInfo.date || "N/A",
      Imaging_Modality: modTag,
      Device_Type: devTag,
      Image_Name: imageSrc ? (imageSrc.slice(0, 30) + "...") : "Patient Image",
      Annotation_ID: ann.id,
      Shape_Type: ann.type,
      Cancer_Lesion_Type: ann.cancerType || "OSCC",
      Confidence_Probability: `${ann.probability || 80}%`,
      Severity_Grade: ann.severity || "Grade I",
      Anatomical_Location: ann.location || "Buccal Mucosa",
      Annotated_Coordinates_JSON: coordsJSON,
      BoundingBox_X: bbox.x,
      BoundingBox_Y: bbox.y,
      BoundingBox_Width: bbox.width,
      BoundingBox_Height: bbox.height,
      Diagnostic_Observations_System: ann.notes || "System diagnostic note",
      Doctor_Observation: ann.doctorObservation || patientInfo.doctorObservation || "Doctor clinical observation",
      Verification_Status: patientInfo.verificationStatus || "Verified",
      Annotated_At: now
    });
  });

  return rows;
};

/**
 * Generate CSV dataset string (Excel compatible with UTF-8 BOM)
 */
export const convertRowsToCSV = (rows) => {
  if (!rows || rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const csvLines = [headers.join(",")];

  rows.forEach((row) => {
    const line = headers.map((header) => {
      let val = row[header];
      if (val === null || val === undefined) val = "";
      val = String(val).replace(/"/g, '""'); // Escape double quotes
      if (val.includes(",") || val.includes("\n") || val.includes('"')) {
        return `"${val}"`;
      }
      return val;
    }).join(",");
    csvLines.push(line);
  });

  return "\uFEFF" + csvLines.join("\n"); // UTF-8 BOM for Excel opening
};

/**
 * Save dataset to LocalStorage and trigger Excel download
 */
export const saveAndExportExcelDataset = (patientInfo, annotations, imageSrc, downloadFile = true) => {
  const newRows = buildDatasetRows(patientInfo, annotations, imageSrc);

  let existingDataset = [];
  try {
    const stored = localStorage.getItem(DATASET_STORAGE_KEY);
    if (stored) existingDataset = JSON.parse(stored);
  } catch (e) {
    existingDataset = [];
  }

  // Replace existing rows for this Patient ID to keep dataset updated
  const filteredDataset = existingDataset.filter((r) => r.Patient_ID !== patientInfo.id);
  const updatedDataset = [...filteredDataset, ...newRows];

  localStorage.setItem(DATASET_STORAGE_KEY, JSON.stringify(updatedDataset));

  const csvContent = convertRowsToCSV(updatedDataset);

  if (downloadFile) {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `DeepNet_Doctor_Annotated_Dataset_${patientInfo.id || "Master"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return { dataset: updatedDataset, csvContent, newRowCount: newRows.length };
};
