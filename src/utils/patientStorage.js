import { patientsApi } from "../services/api";

const PATIENTS_STORAGE_KEY = "icmr_oral_cancer_patients_v1";
const SELECTED_PATIENT_KEY = "icmr_selected_patient_id";

/**
 * Safe write to localStorage that protects against QuotaExceededError.
 * If quota is exceeded, it evicts oversized base64 data URLs from patients,
 * ensuring the patient records, annotations, and diagnoses are never lost
 * and no unhandled exceptions are thrown to the UI.
 */
export const safeSavePatientsToStorage = (list) => {
  if (!Array.isArray(list)) return false;
  try {
    localStorage.setItem(PATIENTS_STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch (err) {
    console.warn("[patientStorage] localStorage quota exceeded, evicting large image blobs...", err);

    // Pass 1: Strip large base64 data: URLs (> 30KB) from patients
    try {
      const sanitized = list.map((p) => {
        if (p.imageSrc && typeof p.imageSrc === "string" && p.imageSrc.startsWith("data:") && p.imageSrc.length > 30000) {
          return { ...p, imageSrc: "" };
        }
        return p;
      });
      localStorage.setItem(PATIENTS_STORAGE_KEY, JSON.stringify(sanitized));
      console.info("[patientStorage] Successfully saved after stripping large image blobs.");
      return true;
    } catch (_) {}

    // Pass 2: Strip ALL base64 data: URLs from all patients
    try {
      const noDataUrls = list.map((p) => {
        if (p.imageSrc && typeof p.imageSrc === "string" && p.imageSrc.startsWith("data:")) {
          return { ...p, imageSrc: "" };
        }
        return p;
      });
      localStorage.setItem(PATIENTS_STORAGE_KEY, JSON.stringify(noDataUrls));
      console.info("[patientStorage] Successfully saved after stripping all base64 data URLs.");
      return true;
    } catch (_) {}

    // Pass 3: Free other non-essential localStorage keys
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && key !== PATIENTS_STORAGE_KEY && key !== SELECTED_PATIENT_KEY) {
          localStorage.removeItem(key);
        }
      }
      localStorage.setItem(PATIENTS_STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (_) {}

    console.error("[patientStorage] Could not persist to localStorage due to browser storage quota.");
    return false;
  }
};

// Default GMCH Clinical Dataset Patients (RGB + UV Dual-Modality)
const DEFAULT_PATIENTS = [
  {
    id: "PAT-2026-8679",
    name: "Ramesh tendulkar",
    age: 59,
    gender: "Male",
    ageSex: "59M",
    contact: "9876543210",
    email: "ramesh.tendulkar@example.com",
    tobacco: "Gutkha / Khaini (>10 yrs)",
    riskCategory: "Moderate Risk",
    symptoms: "White mucosal patch on right buccal mucosa, mild discomfort",
    symptom: "White mucosal patch on right buccal mucosa, mild discomfort",
    cancerType: "Leukoplakia",
    imagingModality: "wle",
    aiConfidence: 89.5,
    date: "31 Aug 2026",
    examDate: "31 Aug 2026",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-001.jpg",
    verificationStatus: "Draft",
    address: "Mumbai, Maharashtra",
    createdAt: 1725100000000,
    annotations: [
      {
        id: "ann-8679-1",
        type: "polygon",
        label: "Leukoplakia",
        cancerType: "Leukoplakia",
        confidence: 89.5,
        probability: 89.5,
        severity: "Homogeneous Leukoplakia",
        location: "Buccal Mucosa",
        anatomicalSite: "Buccal Mucosa",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 350, y: 490 },
          { x: 400, y: 485 },
          { x: 435, y: 520 },
          { x: 425, y: 570 },
          { x: 380, y: 585 },
          { x: 345, y: 540 }
        ]
      },
      {
        id: "ann-8679-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "Leukoplakia",
        confidence: 89.5,
        probability: 89.5,
        severity: "Homogeneous Leukoplakia",
        location: "Buccal Mucosa",
        anatomicalSite: "Buccal Mucosa",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 340,
        y: 480,
        width: 100,
        height: 110
      }
    ]
  },
  {
    id: "P001",
    name: "John Doe",
    age: 45,
    gender: "Male",
    ageSex: "45M",
    contact: "9876543210",
    email: "john.doe@example.com",
    tobacco: "Bidi smoking (occasional)",
    riskCategory: "Not Assessed",
    symptoms: "Oral ulcer, pain on chewing",
    symptom: "Oral ulcer, pain on chewing",
    cancerType: "OSCC",
    imagingModality: "wle",
    aiConfidence: 91.0,
    date: "2025-01-15",
    examDate: "2025-01-15",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-002.jpg",
    verificationStatus: "Draft",
    address: "Delhi, India",
    createdAt: 1724000000000,
    annotations: [
      {
        id: "ann-p001-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 91.0,
        probability: 91.0,
        severity: "Invasive Carcinoma Stage I",
        location: "Lateral Border of Tongue",
        anatomicalSite: "Lateral Border of Tongue",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 360, y: 530 },
          { x: 420, y: 520 },
          { x: 460, y: 570 },
          { x: 440, y: 640 },
          { x: 380, y: 650 },
          { x: 340, y: 590 }
        ]
      },
      {
        id: "ann-p001-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 91.0,
        probability: 91.0,
        severity: "Invasive Carcinoma Stage I",
        location: "Lateral Border of Tongue",
        anatomicalSite: "Lateral Border of Tongue",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 335,
        y: 510,
        width: 135,
        height: 145
      }
    ]
  },
  {
    id: "PAT-GMCH-RGB-001",
    name: "Ramesh Kumar",
    ageSex: "54M",
    age: 54,
    gender: "Male",
    tobacco: "Heavy Bidi / Gutkha (>15 yrs)",
    symptom: "Severe burning sensation, indurated ulcer on lower gingiva",
    riskCategory: "High Risk",
    date: "19 Nov 2026",
    examDate: "19 Nov 2026",
    imagingModality: "wle",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-001.jpg",
    verificationStatus: "Draft",
    aiConfidence: 99.8,
    cancerType: "OSCC",
    createdAt: 1723000000000,
    annotations: [
      {
        id: "ann-rgb001-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 99.8,
        probability: 99.8,
        severity: "Invasive Carcinoma Stage II",
        location: "Lower Gingiva",
        anatomicalSite: "Lower Gingiva",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 270, y: 540 },
          { x: 340, y: 530 },
          { x: 390, y: 580 },
          { x: 380, y: 650 },
          { x: 310, y: 670 },
          { x: 260, y: 610 }
        ]
      },
      {
        id: "ann-rgb001-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 99.8,
        probability: 99.8,
        severity: "Invasive Carcinoma Stage II",
        location: "Lower Gingiva",
        anatomicalSite: "Lower Gingiva",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 250,
        y: 520,
        width: 150,
        height: 160
      }
    ]
  },
  {
    id: "PAT-GMCH-RGB-002",
    name: "Baldev Singh",
    ageSex: "62M",
    age: 62,
    gender: "Male",
    tobacco: "Heavy Bidi / Gutkha (>15 yrs)",
    symptom: "Non-healing ulcer with bleeding on buccal mucosa",
    riskCategory: "High Risk",
    date: "19 Nov 2026",
    examDate: "19 Nov 2026",
    imagingModality: "wle",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-002.jpg",
    verificationStatus: "Draft",
    aiConfidence: 99.5,
    cancerType: "OSCC",
    createdAt: 1722000000000,
    annotations: [
      {
        id: "ann-rgb002-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 99.5,
        probability: 99.5,
        severity: "Invasive Carcinoma Stage II",
        location: "Buccal Mucosa",
        anatomicalSite: "Buccal Mucosa",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 370, y: 540 },
          { x: 430, y: 530 },
          { x: 470, y: 580 },
          { x: 450, y: 650 },
          { x: 390, y: 660 },
          { x: 350, y: 600 }
        ]
      },
      {
        id: "ann-rgb002-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 99.5,
        probability: 99.5,
        severity: "Invasive Carcinoma Stage II",
        location: "Buccal Mucosa",
        anatomicalSite: "Buccal Mucosa",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 345,
        y: 520,
        width: 135,
        height: 150
      }
    ]
  },
  {
    id: "PAT-GMCH-RGB-003",
    name: "Sunita Sharma",
    ageSex: "48F",
    age: 48,
    gender: "Female",
    tobacco: "Heavy Bidi / Gutkha (>15 yrs)",
    symptom: "Fiery red velvety patch with mucosal tenderness",
    riskCategory: "High Risk",
    date: "19 Nov 2026",
    examDate: "19 Nov 2026",
    imagingModality: "wle",
    imageSrc: "/samples/gmch/PAT-GMCH-RGB-003.jpg",
    verificationStatus: "Draft",
    aiConfidence: 97.8,
    cancerType: "Erythroplakia",
    createdAt: 1721000000000,
    annotations: [
      {
        id: "ann-rgb003-1",
        type: "polygon",
        label: "Erythroplakia",
        cancerType: "Erythroplakia",
        confidence: 97.8,
        probability: 97.8,
        severity: "High-Grade Dysplasia",
        location: "Soft Palate",
        anatomicalSite: "Soft Palate",
        imagingModality: "wle",
        aiGenerated: true,
        points: [
          { x: 280, y: 530 },
          { x: 350, y: 520 },
          { x: 400, y: 570 },
          { x: 390, y: 640 },
          { x: 320, y: 660 },
          { x: 270, y: 600 }
        ]
      },
      {
        id: "ann-rgb003-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "Erythroplakia",
        confidence: 97.8,
        probability: 97.8,
        severity: "High-Grade Dysplasia",
        location: "Soft Palate",
        anatomicalSite: "Soft Palate",
        imagingModality: "wle",
        aiGenerated: true,
        visible: true,
        x: 260,
        y: 510,
        width: 150,
        height: 160
      }
    ]
  },
  {
    id: "PAT-GMCH-UV-019",
    name: "Harpreet Kaur",
    ageSex: "51F",
    age: 51,
    gender: "Female",
    tobacco: "Smoking / Areca Nut",
    symptom: "Palate/alveolar mass under UV autofluorescence loss (FVL)",
    riskCategory: "High Risk",
    date: "18 Nov 2026",
    examDate: "18 Nov 2026",
    imagingModality: "uvled",
    imageSrc: "/samples/gmch/PAT-GMCH-UV-019.jpg",
    verificationStatus: "Draft",
    aiConfidence: 74.3,
    cancerType: "OSCC",
    createdAt: 1720000000000,
    annotations: [
      {
        id: "ann-uv019-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 74.3,
        probability: 74.3,
        severity: "In-Situ Carcinoma",
        location: "Hard Palate",
        anatomicalSite: "Hard Palate",
        imagingModality: "uvled",
        aiGenerated: true,
        points: [
          { x: 740, y: 440 },
          { x: 840, y: 430 },
          { x: 890, y: 490 },
          { x: 860, y: 560 },
          { x: 780, y: 580 },
          { x: 720, y: 520 }
        ]
      },
      {
        id: "ann-uv019-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 74.3,
        probability: 74.3,
        severity: "In-Situ Carcinoma",
        location: "Hard Palate",
        anatomicalSite: "Hard Palate",
        imagingModality: "uvled",
        aiGenerated: true,
        visible: true,
        x: 710,
        y: 420,
        width: 190,
        height: 170
      }
    ]
  },
  {
    id: "PAT-GMCH-UV-020",
    name: "Gurmeet Ram",
    ageSex: "59M",
    age: 59,
    gender: "Male",
    tobacco: "Smoking / Areca Nut",
    symptom: "Floor of mouth induration, dark quenched fluorescence zone",
    riskCategory: "High Risk",
    date: "18 Nov 2026",
    examDate: "18 Nov 2026",
    imagingModality: "uvled",
    imageSrc: "/samples/gmch/PAT-GMCH-UV-020.jpg",
    verificationStatus: "Draft",
    aiConfidence: 73.8,
    cancerType: "OSCC",
    createdAt: 1719000000000,
    annotations: [
      {
        id: "ann-uv020-1",
        type: "polygon",
        label: "OSCC",
        cancerType: "OSCC",
        confidence: 73.8,
        probability: 73.8,
        severity: "Invasive Carcinoma Stage I",
        location: "Floor of Mouth",
        anatomicalSite: "Floor of Mouth",
        imagingModality: "uvled",
        aiGenerated: true,
        points: [
          { x: 720, y: 450 },
          { x: 820, y: 440 },
          { x: 870, y: 500 },
          { x: 850, y: 570 },
          { x: 760, y: 580 },
          { x: 710, y: 520 }
        ]
      },
      {
        id: "ann-uv020-2",
        type: "rectangle",
        label: "ROI Bounding Box",
        cancerType: "OSCC",
        confidence: 73.8,
        probability: 73.8,
        severity: "Invasive Carcinoma Stage I",
        location: "Floor of Mouth",
        anatomicalSite: "Floor of Mouth",
        imagingModality: "uvled",
        aiGenerated: true,
        visible: true,
        x: 700,
        y: 430,
        width: 180,
        height: 160
      }
    ]
  },
  {
    id: "PAT-GMCH-UV-021",
    name: "Kuldeep Verma",
    ageSex: "46M",
    age: 46,
    gender: "Male",
    tobacco: "Smoking / Areca Nut",
    symptom: "Lateral tongue autofluorescence alteration (FVL Grade II)",
    riskCategory: "Moderate Risk",
    date: "18 Nov 2026",
    examDate: "18 Nov 2026",
    imagingModality: "uvled",
    imageSrc: "/samples/gmch/PAT-GMCH-UV-021.jpg",
    verificationStatus: "Draft",
    aiConfidence: 58.0,
    cancerType: "Erythroplakia",
    createdAt: 1718000000000,
    annotations: []
  },
  {
    id: "PAT-GMCH-NORM-001",
    name: "Anjali Devi",
    ageSex: "32F",
    age: 32,
    gender: "Female",
    tobacco: "None / Non-smoker",
    symptom: "None - healthy oral check",
    riskCategory: "Low Risk",
    date: "16 Nov 2026",
    examDate: "16 Nov 2026",
    imagingModality: "uvled",
    imageSrc: "/samples/gmch/PAT-GMCH-NORM-001.jpg",
    verificationStatus: "Draft",
    aiConfidence: 98.2,
    cancerType: "Normal Mucosa",
    createdAt: 1717000000000,
    annotations: []
  },
  {
    id: "PAT-GMCH-NORM-002",
    name: "Vikram Joshi",
    ageSex: "38M",
    age: 38,
    gender: "Male",
    tobacco: "None / Non-smoker",
    symptom: "None - healthy oral check",
    riskCategory: "Low Risk",
    date: "16 Nov 2026",
    examDate: "16 Nov 2026",
    imagingModality: "uvled",
    imageSrc: "/samples/gmch/PAT-GMCH-NORM-002.jpg",
    verificationStatus: "Draft",
    aiConfidence: 98.2,
    cancerType: "Normal Mucosa",
    createdAt: 1716000000000,
    annotations: []
  }
];

// ─────────────────────────────────────────────────────────────────
//  FILE SYSTEM ACCESS API HELPERS (cross-system JSON file sharing)
// ─────────────────────────────────────────────────────────────────

/** Stored file handle for persistent access (session-level) */
let _fileHandle = null;

/** Returns true if the browser supports File System Access API */
export const isFileSystemSupported = () =>
  typeof window !== "undefined" && "showOpenFilePicker" in window;

/** Set a file handle from outside (e.g. after user picks a file) */
export const setFileHandle = (handle) => {
  _fileHandle = handle;
};

export const getFileHandle = () => _fileHandle;

/**
 * Ask user to pick or create a shared patients.json file.
 * Returns the file handle or null.
 */
export const pickSharedFile = async () => {
  if (!isFileSystemSupported()) return null;
  try {
    const [handle] = await window.showOpenFilePicker({
      types: [
        {
          description: "ICMR Patients Data (JSON)",
          accept: { "application/json": [".json"] }
        }
      ],
      multiple: false
    });
    _fileHandle = handle;
    // Read + merge into localStorage
    await syncFromFile();
    return handle;
  } catch (err) {
    // User cancelled or error
    return null;
  }
};

/**
 * Ask user to CREATE a new shared patients.json file.
 */
export const createSharedFile = async () => {
  if (!isFileSystemSupported()) return null;
  try {
    const handle = await window.showSaveFilePicker({
      suggestedName: "icmr_patients_data.json",
      types: [
        {
          description: "ICMR Patients Data (JSON)",
          accept: { "application/json": [".json"] }
        }
      ]
    });
    _fileHandle = handle;
    // Write current localStorage data into the new file
    await writeToFile(getAllPatients());
    return handle;
  } catch (err) {
    return null;
  }
};

/**
 * Read patients from the linked file and merge into localStorage.
 * File data takes precedence for new/updated records; local records
 * that don't exist in the file are added to the file.
 */
export const syncFromFile = async () => {
  if (!_fileHandle) return false;
  try {
    const file = await _fileHandle.getFile();
    const text = await file.text();
    const filePatients = JSON.parse(text);
    if (!Array.isArray(filePatients)) return false;

    const localPatients = _getRawLocalPatients();

    // Merge: file is source-of-truth for IDs in file;
    // local-only IDs are pushed to file patients list
    const fileIds = new Set(filePatients.map((p) => p.id));
    const localOnly = localPatients.filter((p) => !fileIds.has(p.id));
    const merged = [...filePatients, ...localOnly];

    // Save merged back to localStorage & send to API
    localStorage.setItem(PATIENTS_STORAGE_KEY, JSON.stringify(merged));
    try { await patientsApi.importBulk(merged); } catch {}
    // Write merged back to file (so local-only patients propagate)
    if (localOnly.length > 0) {
      await writeToFile(merged);
    }
    return true;
  } catch (err) {
    console.warn("syncFromFile failed:", err);
    return false;
  }
};

/**
 * Write the patients array to the linked JSON file.
 */
export const writeToFile = async (patients) => {
  if (!_fileHandle) return false;
  try {
    const writable = await _fileHandle.createWritable();
    await writable.write(
      JSON.stringify(patients, null, 2)
    );
    await writable.close();
    return true;
  } catch (err) {
    console.warn("writeToFile failed:", err);
    return false;
  }
};

/**
 * Download the current patient list as a JSON file (fallback for
 * browsers without File System Access API, or for manual sharing).
 */
export const downloadPatientsJSON = () => {
  const patients = getAllPatients();
  const blob = new Blob([JSON.stringify(patients, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `icmr_patients_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

/**
 * Import patients from a JSON file selected by the user (no File
 * System Access API needed — works everywhere, one-time import).
 * Returns a promise that resolves with count of imported patients.
 */
export const importPatientsFromFile = () => {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) {
        resolve(0);
        return;
      }
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const imported = JSON.parse(ev.target.result);
          if (!Array.isArray(imported)) {
            reject(new Error("Invalid format: expected a JSON array"));
            return;
          }
          let count = imported.length;
          try {
            const apiRes = await patientsApi.importBulk(imported);
            if (apiRes && apiRes.count !== undefined) count = apiRes.count;
          } catch (err) {
            console.warn("Import to API failed, merging locally");
          }

          const existing = _getRawLocalPatients();
          const existingIds = new Set(existing.map((p) => p.id));
          imported.forEach((p) => {
            if (p.id && !existingIds.has(p.id)) {
              existing.push(p);
            } else if (p.id && existingIds.has(p.id)) {
              const idx = existing.findIndex((ep) => ep.id === p.id);
              if (idx >= 0) existing[idx] = { ...existing[idx], ...p };
            }
          });
          safeSavePatientsToStorage(existing);
          resolve(count);
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsText(file);
    };
    document.body.appendChild(input);
    input.click();
    document.body.removeChild(input);
  });
};

// ─────────────────────────────────────────────────────────────────
//  LOCAL STORAGE & BACKEND API INTEGRATION HELPERS
// ─────────────────────────────────────────────────────────────────

export const cleanPatientName = (name) => {
  if (!name) return "";
  return String(name)
    .replace(/\s*\[.*?\]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/(^|[\s.\-/'])(\p{L})/gu, (_, sep, ch) => `${sep}${ch.toUpperCase()}`);
};

const normalizeAnnotation = (ann) => {
  if (!ann || typeof ann !== "object") return ann;
  let geometry = ann.geometry;
  if (!geometry) {
    if (Array.isArray(ann.points)) {
      geometry = { points: ann.points };
    } else if (ann.type === "rectangle" && typeof ann.x === "number" && typeof ann.y === "number") {
      geometry = { x: ann.x, y: ann.y, width: ann.width ?? 100, height: ann.height ?? 100 };
    } else if (ann.type === "circle" && typeof ann.cx === "number" && typeof ann.cy === "number") {
      geometry = { cx: ann.cx, cy: ann.cy, r: ann.r ?? 40 };
    } else if (ann.type === "point" && typeof ann.x === "number" && typeof ann.y === "number") {
      geometry = { x: ann.x, y: ann.y };
    }
  }
  return {
    ...ann,
    cancerType: ann.cancerType || ann.label || "OSCC",
    probability: typeof ann.probability === "number" ? ann.probability : (typeof ann.confidence === "number" ? ann.confidence : 90),
    visible: ann.visible !== false,
    ...(geometry ? { geometry } : {})
  };
};

export const sanitizeAnnotations = (anns) => {
  let list = [];
  if (Array.isArray(anns)) {
    list = anns;
  } else if (typeof anns === "string" && anns.trim()) {
    try {
      const parsed = JSON.parse(anns);
      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      list = [];
    }
  }
  return list.filter(Boolean).map(normalizeAnnotation);
};

const _getRawLocalPatients = () => {
  try {
    const data = localStorage.getItem(PATIENTS_STORAGE_KEY);
    let list = [];
    if (data) {
      list = JSON.parse(data);
      if (!Array.isArray(list)) list = [];
    }
    // Automatically merge GMCH and registered dataset patients if not already in list,
    // enrich default annotations only for untouched seed records, and clean patient names.
    let changed = false;

    // Clean existing stored patient names (e.g. remove [GMCH RGB])
    list.forEach((p) => {
      const cleaned = cleanPatientName(p.name);
      if (p.name !== cleaned) {
        p.name = cleaned;
        changed = true;
      }
    });

    DEFAULT_PATIENTS.forEach((dp) => {
      const idx = list.findIndex((p) => p.id === dp.id);
      if (idx === -1) {
        list.push({ ...dp, name: cleanPatientName(dp.name), annotations: sanitizeAnnotations(dp.annotations) });
        changed = true;
      } else {
        // Only backfill default annotations if the patient has never been edited/saved by user
        if (!list[idx].updatedAt && (!list[idx].annotations || list[idx].annotations.length === 0) && dp.annotations && dp.annotations.length > 0) {
          list[idx] = { ...list[idx], annotations: sanitizeAnnotations(dp.annotations) };
          changed = true;
        }
        if (list[idx].name !== cleanPatientName(list[idx].name)) {
          list[idx].name = cleanPatientName(list[idx].name);
          changed = true;
        }
      }
    });
    if (changed) {
      safeSavePatientsToStorage(list);
    }
    return list.map((p) => ({
      ...p,
      name: cleanPatientName(p.name),
      imageSrc: p.imageSrc || "",
      annotations: sanitizeAnnotations(p.annotations)
    }));
  } catch {
    return DEFAULT_PATIENTS.map((p) => ({
      ...p,
      name: cleanPatientName(p.name),
      annotations: sanitizeAnnotations(p.annotations)
    }));
  }
};

// Initialize LocalStorage if empty
export const initPatientStorage = () => {
  const existing = localStorage.getItem(PATIENTS_STORAGE_KEY);
  if (!existing) {
    safeSavePatientsToStorage(DEFAULT_PATIENTS.map((p) => ({ ...p, annotations: sanitizeAnnotations(p.annotations) })));
  }
};

/**
 * Async fetch patients from backend API and merge with local cache
 * without overwriting newer local annotations or offline edits.
 */
export const fetchPatientsFromApi = async () => {
  const localPatients = _getRawLocalPatients();
  try {
    const apiPatients = await patientsApi.getAll();
    if (Array.isArray(apiPatients) && apiPatients.length > 0) {
      const localMap = new Map(localPatients.map((p) => [p.id, p]));
      const merged = apiPatients.map((p) => {
        const apiCleaned = {
          ...p,
          name: cleanPatientName(p.name),
          imageSrc: p.imageSrc || "",
          annotations: sanitizeAnnotations(p.annotations)
        };
        const local = localMap.get(p.id);
        if (!local) return apiCleaned;

        const localTs = Number(local.updatedAt || 0);
        const apiTs = Number(apiCleaned.updatedAt || 0);
        // Preserve local record when locally modified more recently or when local has
        // saved annotations that haven't reached the backend yet.
        const localHasNewerEdits =
          (localTs > apiTs && localTs > 0) ||
          (local.annotations.length > 0 && apiCleaned.annotations.length === 0);

        if (localHasNewerEdits) {
          return {
            ...apiCleaned,
            ...local,
            imageSrc: local.imageSrc || apiCleaned.imageSrc || "",
            annotations: local.annotations
          };
        }
        return {
          ...apiCleaned,
          imageSrc: apiCleaned.imageSrc || local.imageSrc || ""
        };
      });

      // Keep any local-only patients not yet returned by API
      const apiIds = new Set(merged.map((p) => p.id));
      localPatients.forEach((lp) => {
        if (lp.id && !apiIds.has(lp.id)) {
          merged.push(lp);
        }
      });

      safeSavePatientsToStorage(merged);
      return merged;
    }
  } catch (err) {
    console.warn("fetchPatientsFromApi failed, returning local cache:", err.message);
  }
  return localPatients;
};

// GET ALL PATIENTS (Returns cached/local data immediately)
export const getAllPatients = () => {
  initPatientStorage();
  return _getRawLocalPatients();
};

// GET SINGLE PATIENT BY ID
export const getPatientById = (id) => {
  if (!id) return null;
  const patients = getAllPatients();
  const found = patients.find((p) => p.id === id);
  if (!found) return null;
  return {
    ...found,
    imageSrc: found.imageSrc || "",
    annotations: sanitizeAnnotations(found.annotations)
  };
};

// GET CURRENTLY SELECTED PATIENT ID
export const getSelectedPatientId = () => {
  initPatientStorage();
  const selected = localStorage.getItem(SELECTED_PATIENT_KEY);
  const patients = getAllPatients();
  if (selected && patients.some((p) => p.id === selected)) {
    return selected;
  }
  return patients[0]?.id || null;
};

// SET CURRENTLY SELECTED PATIENT ID
export const setSelectedPatientId = (id) => {
  try {
    localStorage.setItem(SELECTED_PATIENT_KEY, id);
  } catch (_) {}
};

// SAVE OR UPDATE PATIENT — sends to API & writes to localStorage
export const savePatient = async (patientData) => {
  const patients = getAllPatients();
  const normalizedData = {
    ...patientData,
    annotations: sanitizeAnnotations(patientData.annotations),
    updatedAt: Date.now()
  };
  const index = patients.findIndex((p) => p.id === normalizedData.id);

  let updatedPatients;
  if (index >= 0) {
    updatedPatients = patients.map((p) =>
      p.id === normalizedData.id ? { ...p, ...normalizedData } : p
    );
  } else {
    updatedPatients = [normalizedData, ...patients];
  }

  safeSavePatientsToStorage(updatedPatients);
  setSelectedPatientId(normalizedData.id);

  // Send to backend API
  try {
    await patientsApi.save(normalizedData);
  } catch (err) {
    console.warn("Backend API save failed, saved locally:", err.message);
  }

  // Also write to shared file if linked
  if (_fileHandle) {
    await writeToFile(updatedPatients);
  }

  return normalizedData;
};

// DELETE PATIENT — sends DELETE to API & removes from local cache
export const deletePatient = async (id) => {
  const patients = getAllPatients();
  const updated = patients.filter((p) => p.id !== id);
  safeSavePatientsToStorage(updated);
  if (getSelectedPatientId() === id && updated.length > 0) {
    setSelectedPatientId(updated[0].id);
  }

  try {
    await patientsApi.delete(id);
  } catch (err) {
    console.warn("Backend API delete failed, deleted locally:", err.message);
  }

  if (_fileHandle) {
    await writeToFile(updated);
  }
};

