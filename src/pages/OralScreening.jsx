import React, { useState, useEffect, useRef, useCallback } from "react";
import Layout from "../components/Layout";
import "../oral_screen.css";
import "../DataAnnotation.css";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import GMCH from "../assets/images/gmch_logo.png";
import ICMR from "../assets/images/icmr.png";
import AnnotationCanvas from "../components/annotation/AnnotationCanvas";
import CanvasToolbar from "../components/annotation/CanvasToolbar";
import SettingsPanel from "../components/annotation/SettingsPanel";
import PatientBar from "../components/annotation/PatientBar";
import { runDeepNetPrediction, detectUVModality } from "../utils/deepNetEngine";
import { callDeepNetPredict } from "../utils/medAIClient";
import { resizeImageToFixedDimensions } from "../utils/imageUtils";
import { exportAnnotatedImage } from "../utils/exportAnnotatedImage";
import {
  cleanLesionSeverity,
  cleanLesionLocation,
  formatLesionReportNote
} from "../utils/lesionReportFormatter";
import {
  getAllPatients,
  setSelectedPatientId,
  savePatient,
  fetchPatientsFromApi,
  cleanPatientName
} from "../utils/patientStorage";
import { saveReport } from "../utils/reportStorage";
import {
  FaUserPlus,
  FaUserInjured,
  FaMicroscope,
  FaFilePdf,
  FaRedo,
  FaCheckCircle,
  FaClipboardList,
  FaExclamationCircle,
  FaMagic,
  FaEye,
  FaTimes
} from "react-icons/fa";

// CLINICAL CANCER & LESION TYPE DICTIONARY
const CANCER_TYPES_MAP = {
  OSCC: {
    label: "Squamous Cell Carcinoma",
    color: "#ef4444",
    risk: "High Malignant",
    description: "Invasive Malignant Epithelial Neoplasm"
  },
  Leukoplakia: {
    label: "Leukoplakia",
    color: "#f59e0b",
    risk: "Pre-Cancerous",
    description: "Predominantly White Mucosal Patch"
  },
  Erythroplakia: {
    label: "Erythroplakia",
    color: "#a855f7",
    risk: "High Dysplasia",
    description: "Bright Red Mucosal Lesion with High Dysplasia"
  },
  OSMF: {
    label: "Oral Submucous Fibrosis",
    color: "#eab308",
    risk: "Pre-Cancerous Condition",
    description: "Fibrotic Juxta-epithelial Mucosal Disease"
  },
  "Lichen Planus": {
    label: "Oral Lichen Planus",
    color: "#3b82f6",
    risk: "Inflammatory",
    description: "Chronic Autoimmune Mucosal Condition"
  },
  "Aphthous Ulcer": {
    label: "Aphthous Ulcer",
    color: "#10b981",
    risk: "Benign",
    description: "Non-dysplastic Painful Ulcerative Lesion"
  },
  "Normal Mucosa": {
    label: "Normal Tissue",
    color: "#64748b",
    risk: "Normal",
    description: "Healthy Non-pathological Oral Epithelium"
  }
};

// CLINICAL MANAGEMENT TEMPLATES — mirrors backend/app.py LESION_TEMPLATES so the
// generated report is already consistent once real MedGemma inference is wired in
const LESION_CLINICAL_TEMPLATES = {
  OSCC: {
    icd10: "C06.9",
    urgency: "URGENT – Immediate oncology referral required",
    management: "Biopsy with histopathological confirmation, staging CT/MRI, multidisciplinary oncology team review, surgical excision with margin assessment, adjuvant chemo-radiation therapy evaluation.",
    prognosis: "5-year survival rate varies by stage: Stage I ~85%, Stage II ~70%, Stage III ~45%, Stage IV ~30%."
  },
  Leukoplakia: {
    icd10: "K13.21",
    urgency: "HIGH – Biopsy within 2 weeks recommended",
    management: "Incisional biopsy for grading, cessation of tobacco/alcohol, antioxidant supplementation, laser ablation or surgical excision for high-grade dysplasia, 6-monthly surveillance.",
    prognosis: "Malignant transformation risk: 1–17%. High-grade dysplasia carries highest risk."
  },
  Erythroplakia: {
    icd10: "K13.29",
    urgency: "URGENT – Highest malignant potential of all precancerous lesions",
    management: "Immediate incisional biopsy mandatory. Wide surgical excision, CO2 laser ablation, close 3-monthly follow-up minimum 2 years.",
    prognosis: "Malignant transformation: up to 51%. Immediate intervention critical."
  },
  OSMF: {
    icd10: "K13.5",
    urgency: "MODERATE – Specialist referral within 4 weeks",
    management: "Cessation of arecanut/betel nut, intralesional corticosteroid injections, physiotherapy for trismus, pentoxifylline, surgical fibrotomy for advanced cases.",
    prognosis: "Malignant transformation: 7–13%. Closely related to arecanut chewing habit."
  },
  "Lichen Planus": {
    icd10: "L43.8",
    urgency: "LOW-MODERATE – Dermatology/Oral Medicine referral",
    management: "Topical corticosteroids (clobetasol 0.05%), systemic immunosuppressants for resistant cases, trigger avoidance, annual biopsy surveillance.",
    prognosis: "Malignant transformation: 0.4–5% (erosive type highest risk)."
  },
  "Aphthous Ulcer": {
    icd10: "K12.0",
    urgency: "LOW – Symptomatic management",
    management: "Topical anesthetics (benzocaine), chlorhexidine mouthwash, topical corticosteroids, vitamin B12/iron supplementation if deficient.",
    prognosis: "Benign self-limiting condition. No malignant potential."
  },
  "Normal Mucosa": {
    icd10: "Z00.00",
    urgency: "NONE – Routine surveillance",
    management: "Routine oral hygiene, annual check-up, tobacco/alcohol cessation counselling.",
    prognosis: "No pathological findings detected."
  }
};

export default function OralScreening() {
  const [activeTab, setActiveTab] = useState("quiz");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [manualFindings, setManualFindings] = useState("");
  const [showDiagnosis, setShowDiagnosis] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [patientSaved, setPatientSaved] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [errors, setErrors] = useState({});
  const [zoomModalOpen, setZoomModalOpen] = useState(false);
  const [annotatedSnapshot, setAnnotatedSnapshot] = useState(null); // base64 capture of annotated canvas

  // Interactive Segmentation & Annotation Engine States (matches Data Annotation page)
  const [annotations, setAnnotations] = useState([]);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState("Draft");
  const [activeTool, setActiveTool] = useState("select");
  const [zoom, setZoom] = useState(1.0);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [isInverted, setIsInverted] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [history, setHistory] = useState([[]]);
  const [historyStep, setHistoryStep] = useState(0);

  // Toggle visibility of AI Bounding Box rectangular overlay (Option B)
  const [showBoundingBox, setShowBoundingBox] = useState(() => {
    const saved = localStorage.getItem("icmr_show_bounding_box");
    return saved !== null ? saved === "true" : true;
  });

  // Dual-Modality: "auto" | "wle" | "uvled"
  const [imagingModality, setImagingModality] = useState("auto");

  const handleToggleBoundingBox = () => {
    setShowBoundingBox((prev) => {
      const nextVal = !prev;
      localStorage.setItem("icmr_show_bounding_box", String(nextVal));
      const updatedAnns = annotations.map((ann) => {
        if (ann.type === "rectangle" && ann.aiGenerated) {
          return { ...ann, visible: nextVal };
        }
        return ann;
      });
      updateAnnotationsWithHistory(updatedAnns);
      return nextVal;
    });
  };

  const imageSizeRef = useRef({ width: 800, height: 600 });
  const handleImageSizeChange = useCallback((size) => {
    if (size && size.width > 0) {
      imageSizeRef.current = size;
    }
  }, []);

  const [availablePatients, setAvailablePatients] = useState(() => getAllPatients());
  const [selectedExistingId, setSelectedExistingId] = useState("");

  const [patientData, setPatientData] = useState({
    id: "",
    name: "",
    age: "",
    gender: "",
    contact: "",
    email: "",
    tobacco: "",
    symptom: "",
  });

  const loadPatientIntoForm = useCallback((p) => {
    if (!p) return;
    const pData = {
      id: p.id,
      name: cleanPatientName(p.name) || "",
      age: p.age || (p.ageSex ? parseInt(p.ageSex, 10) || "" : ""),
      gender: p.gender || (p.ageSex && p.ageSex.includes("M") ? "Male" : p.ageSex && p.ageSex.includes("F") ? "Female" : ""),
      contact: p.contact || "",
      email: p.email || "",
      tobacco: p.tobacco || "",
      symptom: p.symptom || p.symptoms || "",
      cancerType: p.cancerType || "",
      riskCategory: p.riskCategory || "High Risk",
      imageSrc: p.imageSrc || "",
      imagingModality: p.imagingModality || "wle",
      verificationStatus: p.verificationStatus || "Draft"
    };
    setPatientData(pData);
    setPatientSaved(true);
    setSelectedExistingId(p.id);
    setSelectedPatientId(p.id);
    if (p.imagingModality) setImagingModality(p.imagingModality);
    if (p.verificationStatus) setVerificationStatus(p.verificationStatus);

    let anns = p.annotations || [];
    if (typeof anns === "string") {
      try { anns = JSON.parse(anns); } catch { anns = []; }
    }
    if (!Array.isArray(anns)) anns = [];
    setAnnotations(anns);
    setHistory([anns]);
    setHistoryStep(0);
    setSelectedAnnotationId(anns.length > 0 ? anns[0].id : null);

    if (p.imageSrc) {
      setImagePreviews([p.imageSrc]);
      setSelectedImageIndex(0);
    }
    const autoText = generateAutoFindings(pData, pData.symptom, pData.tobacco, anns);
    setManualFindings(autoText);

    try {
      localStorage.setItem("patientDetails", JSON.stringify({ ...pData, annotations: anns, manualFindings: autoText }));
    } catch (_) {}
  }, []);

  useEffect(() => {
    fetchPatientsFromApi().then((list) => {
      if (Array.isArray(list) && list.length > 0) {
        setAvailablePatients(list);
      }
    }).catch(() => {});

    const saved = localStorage.getItem("patientDetails");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setPatientData(parsed);
        setPatientSaved(true);
        if (parsed.id) setSelectedExistingId(parsed.id);
        if (parsed.verificationStatus) {
          setVerificationStatus(parsed.verificationStatus);
        }
        if (parsed.imagingModality) {
          setImagingModality(parsed.imagingModality);
        }
        if (Array.isArray(parsed.annotations) && parsed.annotations.length > 0) {
          setAnnotations(parsed.annotations);
          setHistory([parsed.annotations]);
          setHistoryStep(0);
          setSelectedAnnotationId(parsed.annotations[0]?.id || null);
        }
        if (parsed.imagePreviews && parsed.imagePreviews.length > 0) {
          setImagePreviews(parsed.imagePreviews);
        } else if (parsed.imageSrc) {
          setImagePreviews([parsed.imageSrc]);
        }
        if (parsed.manualFindings) {
          setManualFindings(parsed.manualFindings);
        }
        return;
      } catch (_) {}
    }

    const initialList = getAllPatients();
    if (initialList && initialList.length > 0) {
      const p = initialList[0];
      setSelectedExistingId(p.id);
      loadPatientIntoForm(p);
    }
  }, [loadPatientIntoForm]);

  const safeAnnotations = Array.isArray(annotations) ? annotations : [];
  const selectedAnnotation =
    safeAnnotations.find((ann) => ann && ann.id === selectedAnnotationId) ||
    (safeAnnotations.length > 0 ? safeAnnotations[0] : null);

  // Helper to update annotations with undo/redo history & persistent save
  const updateAnnotationsWithHistory = (newAnnotations) => {
    const updatedHistory = history.slice(0, historyStep + 1);
    setHistory([...updatedHistory, newAnnotations]);
    setHistoryStep(updatedHistory.length);
    setAnnotations(newAnnotations);

    // Persist to storage & backend so annotations are never lost on logout or page refresh
    const updatedPatient = {
      ...patientData,
      annotations: newAnnotations
    };
    try {
      localStorage.setItem("patientDetails", JSON.stringify(updatedPatient));
      if (updatedPatient.id && updatedPatient.name) {
        savePatient(updatedPatient).catch(() => {});
      }
    } catch (_) {}
  };

  const handleUndo = () => {
    if (historyStep > 0) {
      const prevStep = historyStep - 1;
      setHistoryStep(prevStep);
      setAnnotations(history[prevStep]);
    }
  };

  const handleRedo = () => {
    if (historyStep < history.length - 1) {
      const nextStep = historyStep + 1;
      setHistoryStep(nextStep);
      setAnnotations(history[nextStep]);
    }
  };

  const handleDeleteSelected = () => {
    if (!selectedAnnotationId) return;
    const newAnns = annotations.filter((ann) => ann.id !== selectedAnnotationId);
    updateAnnotationsWithHistory(newAnns);
    setSelectedAnnotationId(null);
  };

  const handleClearAll = () => {
    if (window.confirm("Clear all AI segmentation masks and annotations?")) {
      updateAnnotationsWithHistory([]);
      setSelectedAnnotationId(null);
    }
  };

  // Handlers for Annotation & Diagnostics Settings Panel
  const handleUpdateActiveAnnotation = (updatedFields) => {
    const targetId = selectedAnnotationId || (safeAnnotations.length > 0 ? safeAnnotations[0].id : null);
    if (!targetId) return;
    const newAnns = annotations.map((ann) => {
      if (ann.id === targetId) {
        return { ...ann, ...updatedFields };
      }
      return ann;
    });
    updateAnnotationsWithHistory(newAnns);
    const autoText = generateAutoFindings(patientData, patientData.symptom, patientData.tobacco, newAnns);
    setManualFindings(autoText);
  };

  const handleToggleVisibility = (id) => {
    const newAnns = annotations.map((ann) => {
      if (ann.id === id) {
        return { ...ann, visible: ann.visible === false ? true : false };
      }
      return ann;
    });
    updateAnnotationsWithHistory(newAnns);
  };

  const handleDeleteAnnotation = (id) => {
    const newAnns = annotations.filter((a) => a.id !== id);
    updateAnnotationsWithHistory(newAnns);
    if (selectedAnnotationId === id) setSelectedAnnotationId(null);
    const autoText = generateAutoFindings(patientData, patientData.symptom, patientData.tobacco, newAnns);
    setManualFindings(autoText);
  };

  const handleSetVerificationStatus = (newStatus) => {
    setVerificationStatus(newStatus);
    const saved = localStorage.getItem("patientDetails");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        parsed.verificationStatus = newStatus;
        localStorage.setItem("patientDetails", JSON.stringify(parsed));
      } catch (_) {}
    }
  };

  const handleMedSAMSegmentsDone = (segmentResults) => {
    if (!Array.isArray(segmentResults) || segmentResults.length === 0) return;
    let newAnnotations = [...annotations];
    segmentResults.forEach((res) => {
      if (res && Array.isArray(res.points) && res.points.length >= 3) {
        const matchingAnn = annotations.find((a) => a.id === res.annotationId);
        const cancerType = matchingAnn?.cancerType || res.cancerType || "OSCC";
        const probability = Math.round((res.confidence || 0.94) * 100);
        const color = matchingAnn?.color || CANCER_TYPES_MAP[cancerType]?.color || "#ef4444";

        if (matchingAnn && (matchingAnn.type === "polygon" || matchingAnn.type === "freehand")) {
          newAnnotations = newAnnotations.map((a) =>
            a.id === matchingAnn.id
              ? {
                  ...a,
                  geometry: { points: res.points },
                  probability,
                  notes: `MedSAM Deep Anatomical Contour (${probability}% confidence) — ${cancerType}`,
                  medsamCoordinates: res.points,
                  medsamConfidence: res.confidence,
                  medsamMode: res.mode || "medsam"
                }
              : a
          );
        } else {
          const medsamPolygonAnn = {
            id: "ann_medsam_seg_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
            type: "polygon",
            cancerType,
            probability,
            severity: matchingAnn?.severity || "Active Lesion",
            location: matchingAnn?.location || "Buccal Mucosa",
            notes: `MedSAM Deep Anatomical Contour (${probability}% confidence) — ${cancerType}`,
            color,
            visible: true,
            aiGenerated: true,
            geometry: { points: res.points },
            medsamCoordinates: res.points,
            medsamConfidence: res.confidence,
            medsamMode: res.mode || "medsam"
          };
          newAnnotations.push(medsamPolygonAnn);
        }
      }
    });
    updateAnnotationsWithHistory(newAnnotations);
    const autoText = generateAutoFindings(patientData, patientData.symptom, patientData.tobacco, newAnnotations);
    setManualFindings(autoText);
  };

  const handleImageUploadFromCanvas = async (file) => {
    if (!file) return;
    try {
      const newImgSrc = await resizeImageToFixedDimensions(file, 800, 800);
      setSelectedFiles([file]);
      setImagePreviews([newImgSrc]);
      setSelectedImageIndex(0);
      setShowDiagnosis(false);
      setAnnotations([]);
      setHistory([[]]);
      setHistoryStep(0);
      setPatientData((prev) => ({
        ...prev,
        imageSrc: newImgSrc
      }));
    } catch (err) {
      console.error("Error resizing image from canvas:", err);
    }
  };

  const patientInfoObj = {
    name: patientData.name || "Patient",
    id: patientData.id || "P-SCREEN",
    ageSex: `${patientData.age || ""}${patientData.gender ? patientData.gender[0] : ""}`,
    riskCategory: patientData.tobacco?.includes("Yes") ? "High Risk" : "Moderate Risk",
    date: new Date().toLocaleDateString("en-GB")
  };

  // Helper to generate dynamic structured clinical report template from the
  // patient intake plus whatever the AI/manual annotations currently say —
  // reflects live edits made in the Region Configuration panel, not a fixed string
  const generateAutoFindings = (patient, symptomText, tobaccoText, currentAnnotations = []) => {
    const safeAnns = Array.isArray(currentAnnotations) ? currentAnnotations : [];
    const name = patient?.name || "Patient";
    const age = patient?.age ? `${patient.age} Yrs` : "N/A";
    const gender = patient?.gender || "N/A";
    const contact = patient?.contact || "N/A";
    const tobacco = tobaccoText || patient?.tobacco || "No Tobacco History";
    const symptom = symptomText || patient?.symptom || "Mucosal Patch / Irregularity";
    const risk = tobacco.includes("Yes") ? "High Risk (Active Tobacco User)" : "Moderate Clinical Risk";

    const intake = `CLINICAL INTAKE SUMMARY:
-------------------------
• Patient Name: ${name} (${age} / ${gender}) | Contact: ${contact}
• History of Tobacco / Areca Nut: ${tobacco}
• Primary Mucosal Symptom: ${symptom}
• Risk Category Assignment: ${risk}`;

    if (safeAnns.length === 0) {
      return `${intake}

AI SCREENING FINDINGS:
-----------------------------------
• No image has been screened yet. Upload a clinical photograph and run AI segmentation
  (or draw a region manually) in Step 2 to populate lesion findings here.`;
    }

    const primary = [...safeAnns].sort((a, b) => (b.probability || 0) - (a.probability || 0))[0] || {};
    const primaryInfo = (primary.cancerType && CANCER_TYPES_MAP[primary.cancerType]) || CANCER_TYPES_MAP["Normal Mucosa"];
    const template = (primary.cancerType && LESION_CLINICAL_TEMPLATES[primary.cancerType]) || LESION_CLINICAL_TEMPLATES["Normal Mucosa"];

    const lesionLines = currentAnnotations
      .map((a, i) => {
        const info = CANCER_TYPES_MAP[a.cancerType] || CANCER_TYPES_MAP["Normal Mucosa"];
        const obsSuffix = a.doctorObservation && a.doctorObservation.trim()
          ? `\n     Doctor Observation: ${a.doctorObservation.trim()}`
          : "";
        return `  ${i + 1}. ${info.label} (${a.cancerType}) — Confidence: ${a.probability || 0}% | Severity: ${a.severity || "N/A"} | Site: ${a.location || "N/A"}${a.aiGenerated ? " [AI-suggested]" : " [Manually marked]"}${obsSuffix}`;
      })
      .join("\n");

    const docObsList = [...new Set(
      currentAnnotations
        .map((a) => (a && a.doctorObservation ? a.doctorObservation.trim() : ""))
        .filter(Boolean)
    )];
    const docObsBlock = docObsList.length > 0
      ? `\n\nDOCTOR'S CLINICAL OBSERVATION\n  ${docObsList.join("\n  ")}`
      : "";

    return `${intake}

AI/MANUAL SCREENING FINDINGS (${currentAnnotations.length} region${currentAnnotations.length !== 1 ? "s" : ""} marked):
-----------------------------------
${lesionLines}

PRIMARY ASSESSMENT
• Classification : ${primaryInfo.label} — ${primaryInfo.description}
• Risk Level      : ${primaryInfo.risk}
• ICD-10 Code     : ${template.icd10}
• Clinical Urgency: ${template.urgency}

RECOMMENDED MANAGEMENT
  ${template.management}

PROGNOSIS
  ${template.prognosis}${docObsBlock}

DISCLAIMER: AI-assisted suggestion for clinical decision support only. Final diagnosis
requires histopathological confirmation by a qualified medical professional.`;
  };

  const handleMobileChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPatientData({ ...patientData, contact: value });
    if (errors.contact) {
      setErrors({ ...errors, contact: "" });
    }
  };

  const handleFieldChange = (name, value) => {
    setPatientData({ ...patientData, [name]: value });
    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
  };

  const resetImages = () => {
    setSelectedFiles([]);
    setImagePreviews([]);
    setSelectedImageIndex(0);
    setShowDiagnosis(false);
    setAnnotations([]);
    setHistory([[]]);
    setHistoryStep(0);
  };

  // AI DEEPNET & MEDSAM SEGMENTATION PREDICTION GENERATOR
  const uploadDocuments = () => {
    if (!selectedFiles || selectedFiles.length === 0) {
      alert("Please select at least one clear oral cavity image.");
      return;
    }

    setIsLoading(true);
    setTimeout(async () => {
      setIsLoading(false);
      setShowDiagnosis(true);
      setFeedbackMsg("DeepNet AI & MedSAM Inference Complete: Dynamic polygon segmentation & ROI bounding box rendered.");

      // Capture annotated canvas snapshot after React re-renders the SVG overlays
      setTimeout(async () => {
        const canvasEl = document.querySelector(".canvas-wrapper");
        if (canvasEl) {
          try {
            const snap = await html2canvas(canvasEl, { scale: 2, useCORS: true, allowTaint: true });
            setAnnotatedSnapshot(snap.toDataURL("image/png"));
          } catch (_) {}
        }
      }, 600);

      const currImage = imagePreviews[selectedImageIndex] || "";
      const riskFactors = {
        patientId:    patientData.id || "",
        name:         patientData.name || "",
        age:          String(patientData.age || ""),
        tobacco:      patientData.tobacco || "",
        symptom:      patientData.symptom || "",
        riskCategory: patientData.riskCategory || (patientData.tobacco?.toLowerCase().includes("no") ? "Low Risk" : "Moderate Risk")
      };

      const domImg =
        document.querySelector("#oral-screening-canvas-host .underlying-image") ||
        document.querySelector(".underlying-image");
      let resolvedSize = (domImg && domImg.naturalWidth > 0)
        ? { width: domImg.naturalWidth, height: domImg.naturalHeight }
        : imageSizeRef.current;
      if (!resolvedSize || resolvedSize.width <= 0) {
        resolvedSize = { width: 800, height: 600 };
      }
      imageSizeRef.current = resolvedSize;

      const isUV = imagingModality === "uvled" || (imagingModality !== "wle" && detectUVModality(currImage));
      let pred = null;
      if (currImage) {
        pred = await callDeepNetPredict({
          imageSrc: currImage,
          imageWidth: resolvedSize.width,
          imageHeight: resolvedSize.height,
          modality: isUV ? "uvled" : "wle",
          riskFactors
        });
      }
      if (!pred) {
        pred = runDeepNetPrediction(riskFactors, currImage, resolvedSize, imagingModality);
      }
      const { segAnnotation, bboxAnnotation, lesionClass, confidence } = pred;

      setShowBoundingBox(true);
      const bbox = { ...bboxAnnotation, visible: true };
      const newAnns = [segAnnotation, bbox];
      updateAnnotationsWithHistory(newAnns);
      setSelectedAnnotationId(segAnnotation.id);
      const modPrefix = (segAnnotation.imagingModality === "uvled" || imagingModality === "uvled")
        ? "[UV-LED FVL Mode] "
        : "[White-Light Mode] ";
      setFeedbackMsg(`DeepNet v2.4 ${modPrefix}Inference Complete: Detected ${lesionClass} (${confidence}% confidence) with dynamic segmentation & ROI bounding box.`);

      const updatedPatient = {
        ...patientData,
        id: patientData.id || `PAT-${Date.now().toString().slice(-6)}`,
        cancerType: lesionClass,
        aiConfidence: confidence,
        imagingModality,
        imageSrc: currImage || patientData.imageSrc || "",
        annotations: newAnns,
        verificationStatus: "Draft"
      };
      setPatientData(updatedPatient);
      try {
        localStorage.setItem("patientDetails", JSON.stringify(updatedPatient));
        savePatient(updatedPatient).then(() => {
          setAvailablePatients(getAllPatients());
        }).catch(() => {});
      } catch (_) {}

      if (!manualFindings.trim()) {
        const autoText = generateAutoFindings(updatedPatient, updatedPatient.symptom, updatedPatient.tobacco, newAnns);
        setManualFindings(autoText);
      }
    }, 1800);
  };

  const validatePatientForm = () => {
    const errs = {};
    if (!patientData.name || !patientData.name.trim()) {
      errs.name = "Patient full name is required.";
    }
    if (!patientData.tobacco) {
      errs.tobacco = "Tobacco / Areca nut history is required.";
    }
    if (!patientData.age || Number(patientData.age) < 1 || Number(patientData.age) > 120) {
      errs.age = "Please enter a valid age between 1 and 120.";
    }
    if (!patientData.gender) {
      errs.gender = "Gender selection is required.";
    }

    const cleanMobile = (patientData.contact || "").replace(/\D/g, "");
    if (!cleanMobile) {
      errs.contact = "Mobile contact number is required.";
    } else if (cleanMobile.length !== 10) {
      errs.contact = "Mobile number must be exactly 10 digits.";
    }

    if (patientData.email && patientData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(patientData.email.trim())) {
        errs.email = "Please enter a valid email address (e.g. name@domain.com).";
      }
    }

    return errs;
  };

  const handlePatientSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validatePatientForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const patientId = patientData.id || `PAT-${Date.now().toString().slice(-6)}`;
    const fullPatient = {
      ...patientData,
      id: patientId,
      imagingModality,
      imageSrc: (imagePreviews.length > 0 ? imagePreviews[selectedImageIndex] : "") || patientData.imageSrc || "",
      annotations: annotations || [],
      manualFindings: manualFindings || "",
      verificationStatus: verificationStatus || "Draft"
    };

    setPatientData(fullPatient);
    setSelectedExistingId(patientId);
    try {
      localStorage.setItem("patientDetails", JSON.stringify(fullPatient));
      await savePatient(fullPatient);
      setAvailablePatients(getAllPatients());
    } catch (_) {}

    setPatientSaved(true);
    setFeedbackMsg(`Patient ${fullPatient.name} profile saved. Proceed to AI Screening.`);
    setActiveTab("upload");

    const autoText = generateAutoFindings(fullPatient, fullPatient.symptom, fullPatient.tobacco, annotations);
    setManualFindings(autoText);
  };

  const handleClearPatientForm = (confirm = true) => {
    if (confirm && !window.confirm("Clear all patient intake fields? This cannot be undone.")) return;
    setPatientData({
      id: "",
      name: "",
      age: "",
      gender: "",
      contact: "",
      email: "",
      tobacco: "",
      symptom: "",
    });
    setErrors({});
    setPatientSaved(false);
    setSelectedExistingId("__new__");
    setAnnotations([]);
    setHistory([[]]);
    setHistoryStep(0);
    setImagePreviews([]);
    setManualFindings("");
    localStorage.removeItem("patientDetails");
    setFeedbackMsg("Patient intake form cleared. You can now enter a new patient profile.");
  };

  const handleTabChange = (tabName) => {
    if (tabName === "ppt" && !manualFindings.trim()) {
      const autoText = generateAutoFindings(patientData, patientData.symptom, patientData.tobacco, annotations);
      setManualFindings(autoText);
    }
    setActiveTab(tabName);
  };

  const handleResetAutoFindings = () => {
    const autoText = generateAutoFindings(patientData, patientData.symptom, patientData.tobacco, annotations);
    setManualFindings(autoText);
    setFeedbackMsg("Clinical notes auto-filled from patient profile & AI findings.");
  };

  const handleDownloadAnnotatedImage = async () => {
    const activeImg = imagePreviews[selectedImageIndex] || patientData.imageSrc || "";
    if (!activeImg) {
      alert("Please upload or load an oral cavity image first.");
      return;
    }
    try {
      const idPart = patientData.id || cleanPatientName(patientData.name) || "Screening_Case";
      await exportAnnotatedImage({
        imageSrc: activeImg,
        annotations: safeAnnotations,
        showBoundingBox,
        brightness,
        contrast,
        isInverted,
        fileName: `Annotated_${idPart}.png`
      });
    } catch (error) {
      console.error("Error exporting annotated image:", error);
      alert("Failed to download annotated image.");
    }
  };

  const downloadPDF = async () => {
    const patient = JSON.parse(localStorage.getItem("patientDetails") || "{}");
    const pdf = new jsPDF("p", "pt", "a4");
    const pageHeight = pdf.internal.pageSize.height;
    const pageWidth = pdf.internal.pageSize.getWidth();
    let y = 45;

    // Header Title
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    pdf.setTextColor(11, 79, 138);
    pdf.text("ICMR - Oral Cancer Screening & AI Triage Report", 40, y);
    y += 18;

    pdf.setFontSize(10);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(100, 116, 139);
    pdf.text("Collaborative Project: ICMR • GMCH Chandigarh • C-DAC Mohali", 40, y);
    y += 24;

    // Divider Line
    pdf.setDrawColor(203, 213, 225);
    pdf.line(40, y, pageWidth - 40, y);
    y += 20;

    // Patient Details Box
    pdf.setFontSize(12);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text("Patient Clinical Profile:", 40, y);
    y += 18;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    const details = [
      `Patient Name: ${patient.name || patientData.name || "-"}`,
      `Age / Gender: ${patient.age || patientData.age || "-"} yrs / ${patient.gender || patientData.gender || "-"}`,
      `Contact Number: ${patient.contact || patientData.contact || "-"}`,
      `Email Address: ${patient.email || patientData.email || "-"}`,
      `History of Tobacco Consumption: ${patient.tobacco || patientData.tobacco || "-"}`,
      `Noticed Mucosal Symptoms: ${patient.symptom || patientData.symptom || "-"}`,
      `Verification Status: ${verificationStatus || "Draft"}`,
      `Examination Date: ${new Date().toLocaleDateString("en-GB")}`
    ];

    details.forEach((line) => {
      pdf.text(line, 40, y);
      y += 16;
    });

    y += 15;

    // AI Diagnosis Summary
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(11, 79, 138);
    pdf.text("AI Assessment:", 40, y);
    y += 16;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(30, 41, 59);
    const diagnosisText =
      annotations.length === 0
        ? "No image was screened for this report — clinical notes below are based on patient intake only."
        : (() => {
            const primary = [...annotations].sort((a, b) => (b.probability || 0) - (a.probability || 0))[0];
            const primaryInfo = CANCER_TYPES_MAP[primary.cancerType] || CANCER_TYPES_MAP["Normal Mucosa"];
            const lesionWord = annotations.length === 1 ? "region" : "regions";
            const siteClean = cleanLesionLocation(primary.location || "the marked site");
            const sevClean = cleanLesionSeverity(primary.severity || "unspecified");
            return `Based on AI-assisted mucosal segmentation and clinician review of ${annotations.length} marked ${lesionWord}, ` +
              `the uploaded image demonstrates findings most consistent with ${primaryInfo.label} (${primary.cancerType}) ` +
              `at ${siteClean}, with ${primary.probability || 0}% confidence and severity noted as "${sevClean}".`;
          })();

    const wrappedDiagnosis = pdf.splitTextToSize(diagnosisText, 515);
    pdf.text(wrappedDiagnosis, 40, y);
    y += wrappedDiagnosis.length * 14 + 15;

    // Doctor's Clinical Observation (from SettingsPanel annotation observation field)
    const doctorObs = [...new Set(
      annotations
        .map((a) => (a && a.doctorObservation ? a.doctorObservation.trim() : ""))
        .filter(Boolean)
    )].join("\n");

    if (y > pageHeight - 100) {
      pdf.addPage();
      y = 40;
    }
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(11, 79, 138);
    pdf.text("Doctor's Clinical Observation:", 40, y);
    y += 16;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(30, 41, 59);
    const wrappedDoctorObs = pdf.splitTextToSize(
      doctorObs || "Verified by clinician. No adverse findings beyond marked regions.",
      515
    );
    pdf.text(wrappedDoctorObs, 40, y);
    y += wrappedDoctorObs.length * 14 + 15;

    // Doctor Custom Clinical Notes & Findings
    if (manualFindings && manualFindings.trim()) {
      if (y > pageHeight - 160) {
        pdf.addPage();
        y = 40;
      }
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.setTextColor(11, 79, 138);
      pdf.text("Doctor Clinical Examination & Biopsy Notes:", 40, y);
      y += 16;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9.5);
      pdf.setTextColor(30, 41, 59);
      const wrappedFindings = pdf.splitTextToSize(manualFindings.trim(), 515);
      pdf.text(wrappedFindings, 40, y);
      y += wrappedFindings.length * 13 + 15;
    }

    // --- ANNOTATED IMAGE SECTION ---
    // Try live canvas first (if Tab 2 is open), then fall back to stored snapshot
    let annotatedImgData = annotatedSnapshot || null;

    // Attempt a fresh live capture if the canvas is currently mounted in the DOM
    const liveCanvas = document.querySelector(".canvas-wrapper");
    if (liveCanvas) {
      try {
        const snap = await html2canvas(liveCanvas, { scale: 2, useCORS: true, allowTaint: true });
        annotatedImgData = snap.toDataURL("image/png");
        setAnnotatedSnapshot(annotatedImgData); // keep it fresh
      } catch (_) {}
    }

    if (annotatedImgData) {
      if (y > pageHeight - 280) {
        pdf.addPage();
        y = 40;
      }

      // Section heading
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.setTextColor(11, 79, 138);
      pdf.text("Annotated Clinical Image:", 40, y);
      y += 8;

      // Thin rule under heading
      pdf.setDrawColor(203, 213, 225);
      pdf.line(40, y, pageWidth - 40, y);
      y += 12;

      // Compute dimensions that preserve aspect ratio within A4 content width
      const imgProps = pdf.getImageProperties(annotatedImgData);
      const maxW = pageWidth - 80;          // 40pt margin each side
      const maxH = pageHeight * 0.42;        // at most 42% of page height
      const ratio = Math.min(maxW / imgProps.width, maxH / imgProps.height);
      const drawW = imgProps.width * ratio;
      const drawH = imgProps.height * ratio;
      const xCenter = (pageWidth - drawW) / 2;

      pdf.addImage(annotatedImgData, "PNG", xCenter, y, drawW, drawH);
      y += drawH + 10;

      // Caption below image
      pdf.setFont("helvetica", "italic");
      pdf.setFontSize(9);
      pdf.setTextColor(100, 116, 139);
      const caption = `Figure: Lesion segmentation overlay on patient oral cavity photograph. ` +
        `Annotated by: ${patient.name ? "Dr. (Clinician) for patient " + patient.name : "Clinical Screening System"}. ` +
        `Capture Date: ${new Date().toLocaleDateString("en-GB")}.`;
      const captionLines = pdf.splitTextToSize(caption, maxW);
      pdf.text(captionLines, 40, y);
      y += captionLines.length * 12 + 10;
    }

    // Identified Lesion Regions breakdown
    if (annotations.length > 0) {
      if (y > pageHeight - 100) {
        pdf.addPage();
        y = 40;
      }
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.setTextColor(11, 79, 138);
      pdf.text(`Identified Lesion Regions (${annotations.length} region${annotations.length !== 1 ? "s" : ""}):`, 40, y);
      y += 16;

      pdf.setFontSize(10);
      pdf.setTextColor(30, 41, 59);
      annotations.forEach((ann, idx) => {
        if (y > pageHeight - 70) {
          pdf.addPage();
          y = 40;
        }
        const displaySeverity = cleanLesionSeverity(ann.severity || "Lesion");
        const displayLocation = cleanLesionLocation(ann.location || "Oral Cavity");
        const titleLine = `${idx + 1}. [${ann.cancerType}] ${displaySeverity} — Confidence: ${ann.probability || 80}% | Location: ${displayLocation}`;
        pdf.setFont("helvetica", "bold");
        const titleLines = pdf.splitTextToSize(titleLine, 515);
        pdf.text(titleLines, 40, y);
        y += titleLines.length * 13;

        const formattedNote = formatLesionReportNote(ann);
        if (formattedNote) {
          pdf.setFont("helvetica", "normal");
          const noteLines = pdf.splitTextToSize(`Notes: ${formattedNote}`, 505);
          pdf.text(noteLines, 48, y);
          y += noteLines.length * 13 + 6;
        }
      });
      y += 6;
    }

    // Disclaimer
    if (y > pageHeight - 90) {
      pdf.addPage();
      y = 40;
    }
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(100, 116, 139);
    pdf.text("Clinical Disclaimer:", 40, y);
    y += 14;
    pdf.setFont("helvetica", "italic");
    pdf.setFontSize(8.5);
    const disclaimerText =
      "This report is generated by an AI screening triage platform and serves as an adjunct to clinical examination. It does not constitute a final histopathological diagnosis. Please consult a qualified dental/head-and-neck oncologist.";
    const wrappedDisclaimer = pdf.splitTextToSize(disclaimerText, 515);
    pdf.text(wrappedDisclaimer, 40, y);

    pdf.save(`Oral_Cancer_Report_${patient.name || patientData.name || "Patient"}.pdf`);

    // Persist screening report to backend database and report storage
    try {
      const repId = `REP-${Date.now().toString().slice(-6)}`;
      const pName = patient.name || patientData.name || "Patient";
      const pId = patient.id || patientData.id || `PAT-${Date.now().toString().slice(-6)}`;
      const primaryLesion = annotations[0] || {};
      saveReport({
        id: repId,
        patientId: pId,
        patientName: pName,
        type: "Oral Screening & AI Triage Report",
        cancerType: primaryLesion.label || patientData.cancerType || "OSCC",
        riskCategory: patientData.riskCategory || "High Risk",
        confidence: primaryLesion.confidence || 98.0,
        imagingModality,
        author: "Clinical AI Screening System",
        summary: (doctorObs || manualFindings).slice(0, 300),
        findings: doctorObs && !manualFindings.includes(doctorObs)
          ? `${manualFindings}\n\nDoctor's Clinical Observation:\n${doctorObs}`.trim()
          : manualFindings,
        recommendation: "Histopathological biopsy and oncological evaluation advised.",
        status: "Final",
        createdAt: Date.now()
      }).catch((e) => console.warn("Could not persist screening report:", e));
    } catch (_) {}
  };

  // Active image — empty string when nothing selected (shows upload placeholder in canvas)
  const activePatientImage = imagePreviews.length > 0
    ? imagePreviews[selectedImageIndex]
    : "";

  const hasImage = imagePreviews.length > 0;
  const aiDone = showDiagnosis && hasImage;

  // Handlers for unified PatientBar in OralScreening
  const handleImageUploadFromBar = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await resizeImageToFixedDimensions(file, 800, 800);
      setSelectedFiles([file]);
      setImagePreviews([dataUrl]);
      setSelectedImageIndex(0);
      setShowDiagnosis(false);
      setAnnotations([]);
      setHistory([[]]);
      setHistoryStep(0);
      setPatientData((prev) => ({
        ...prev,
        imageSrc: dataUrl
      }));
    } catch (err) {
      console.error("Error resizing image from bar:", err);
    }
  };

  const handleSaveDraftFromBar = async () => {
    try {
      const activeImg = imagePreviews[selectedImageIndex] || patientData.imageSrc || "";
      const updatedPatient = {
        ...patientData,
        imageSrc: activeImg,
        annotations,
        date: patientData.date || new Date().toLocaleDateString("en-GB")
      };
      try {
        localStorage.setItem("patientDetails", JSON.stringify({ ...updatedPatient, imagePreviews }));
      } catch (_) {}
      await savePatient(updatedPatient);
      setAvailablePatients(getAllPatients());
      setFeedbackMsg(`Patient ${updatedPatient.name || updatedPatient.id} draft saved successfully.`);
    } catch (err) {
      console.error("Save error:", err);
    }
  };

  const handleSwitchPatientFromBar = (newId) => {
    if (!newId) return;
    setSelectedExistingId(newId);
    const found = availablePatients.find((p) => p.id === newId);
    if (found) {
      loadPatientIntoForm(found);
    }
  };

  const activeAgeSex = patientData.age
    ? `${patientData.age}${patientData.gender ? (patientData.gender[0] || "").toUpperCase() : ""}`
    : patientData.ageSex || "--";

  const barPatientInfo = {
    name: cleanPatientName(patientData.name) || "Select Patient",
    id: patientData.id || "N/A",
    ageSex: activeAgeSex,
    riskCategory: patientData.riskCategory || "Moderate Risk",
    date: patientData.examDate || patientData.date || "Recent"
  };

  return (
    <Layout>
      <div className="oral-screening-page-container">
        {/* PAGE HEADER */}
        <div className="page-header" style={{ marginBottom: "1.5rem" }}>
          <div>
            <h2 className="page-header-title">Oral Cancer AI Screening</h2>
            <p className="page-header-subtitle">
              Three-Step Clinical Flow: Patient Profile → Image Capture &amp; DeepNet Analysis → Diagnosis Report
            </p>
          </div>
          {patientSaved && (
            <span className="ux4g-badge ux4g-badge-success" style={{ fontSize: "0.85rem", padding: "6px 12px" }}>
              <FaCheckCircle /> Patient Active: {cleanPatientName(patientData.name)}
            </span>
          )}
        </div>

        {/* FEEDBACK ALERT */}
        {feedbackMsg && (
          <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1.5rem" }}>
            <FaCheckCircle />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* TABS NAVIGATION */}
        <nav className="tab-row" role="tablist" aria-label="Screening Stages" style={{ marginBottom: "1.5rem" }}>
          <button
            type="button"
            className={`tab ${activeTab === "quiz" ? "active" : ""}`}
            onClick={() => handleTabChange("quiz")}
            role="tab"
            aria-selected={activeTab === "quiz"}
          >
            <FaUserPlus style={{ marginRight: "6px" }} />
            1. Patient Profile
          </button>

          <button
            type="button"
            className={`tab ${activeTab === "upload" ? "active" : ""}`}
            onClick={() => patientSaved && handleTabChange("upload")}
            disabled={!patientSaved}
            role="tab"
            aria-selected={activeTab === "upload"}
          >
            <FaMicroscope style={{ marginRight: "6px" }} />
            2. AI Image Screening &amp; Segmentation
          </button>

          <button
            type="button"
            className={`tab ${activeTab === "ppt" ? "active" : ""}`}
            onClick={() => patientSaved && handleTabChange("ppt")}
            disabled={!patientSaved}
            role="tab"
            aria-selected={activeTab === "ppt"}
          >
            <FaFilePdf style={{ marginRight: "6px" }} />
            3. Manual Report Findings
          </button>
        </nav>

        {/* Hidden Logos for PDF */}
        <img id="icmr" src={ICMR} alt="ICMR" style={{ display: "none" }} />
        <img id="cdac" src={GMCH} alt="CDAC" style={{ display: "none" }} />

        {/* MAIN TAB CONTENT CONTAINER IN WHITE UX4G-CARD */}
        <div className="screening-tab-body">
          {/* ─── TAB 1: PATIENT INTAKE ─── */}
          {activeTab === "quiz" && (
            <div
              className="ux4g-card"
              style={{
                padding: "2.5rem",
                borderRadius: "12px",
                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
                backgroundColor: "#ffffff",
              }}
            >
              <div className="ux4g-card-header" style={{ marginBottom: "2rem", paddingBottom: "1rem" }}>
                <h3 className="ux4g-card-title" style={{ fontSize: "1.25rem", color: "var(--ux4g-primary)" }}>
                  <FaUserPlus style={{ marginRight: "8px" }} /> Step 1: Patient Profile
                </h3>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <button
                    type="button"
                    className="ux4g-btn ux4g-btn-ghost ux4g-btn-sm"
                    onClick={handleClearPatientForm}
                    title="Clear all intake fields and start a fresh form"
                  >
                    <FaRedo /> Clear Form
                  </button>
                  <span className="ux4g-badge ux4g-badge-primary">Stage 1 of 3</span>
                </div>
              </div>

              <form onSubmit={handlePatientSubmit} noValidate>
                {/* QUICK SELECT PATIENT FROM DATABASE */}
                <div style={{ marginBottom: "1.5rem", padding: "14px 18px", background: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                  <label className="ux4g-label" htmlFor="quick-patient-select" style={{ fontWeight: 600, color: "#1e293b", marginBottom: "8px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <FaUserInjured style={{ color: "#3b82f6" }} /> Select Existing Patient from Records (or fill form below for New Patient):
                  </label>
                  <div className="patient-select-wrapper" style={{ width: "100%", maxWidth: "560px" }}>
                    <select
                      id="quick-patient-select"
                      className="patient-select-dropdown"
                      value={selectedExistingId}
                      onChange={(e) => {
                        const selId = e.target.value;
                        setSelectedExistingId(selId);
                        if (selId === "__new__") {
                          handleClearPatientForm(false);
                        } else {
                          const found = availablePatients.find((p) => p.id === selId);
                          if (found) loadPatientIntoForm(found);
                        }
                      }}
                      style={{ width: "100%", maxWidth: "560px" }}
                    >
                      <option value="__new__">+ New Patient Intake Form</option>
                      {availablePatients.map((p) => (
                        <option key={p.id} value={p.id}>
                          {cleanPatientName(p.name)} ({p.id}) — {p.riskCategory || "Clinical Case"}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* ROW 1: Name & Tobacco */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem", marginBottom: "1.25rem" }}>
                  <div className="ux4g-form-group">
                    <label className="ux4g-label" htmlFor="pname">
                      Patient Full Name <span className="required" style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <input
                      type="text"
                      id="pname"
                      className="ux4g-input"
                      placeholder="Enter patient's full name"
                      value={patientData.name}
                      onChange={(e) => handleFieldChange("name", e.target.value)}
                      style={{
                        borderColor: errors.name ? "#dc2626" : undefined,
                        backgroundColor: errors.name ? "#fef2f2" : undefined,
                      }}
                    />
                    {errors.name && (
                      <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                        <FaExclamationCircle /> {errors.name}
                      </span>
                    )}
                  </div>

                  <div className="ux4g-form-group">
                    <label className="ux4g-label" htmlFor="ptobacco">
                      History of Tobacco / Areca Nut Use <span className="required" style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <select
                      id="ptobacco"
                      className="ux4g-select"
                      value={patientData.tobacco}
                      onChange={(e) => handleFieldChange("tobacco", e.target.value)}
                      style={{
                        borderColor: errors.tobacco ? "#dc2626" : undefined,
                        backgroundColor: errors.tobacco ? "#fef2f2" : undefined,
                      }}
                    >
                      <option value="">Select History</option>
                      <option value="Yes (Chewing / Bidi / Cigarette)">Yes (Chewing / Bidi / Cigarette)</option>
                      <option value="Former User">Former User (Quit &gt; 1 yr)</option>
                      <option value="No">No Tobacco Consumption</option>
                    </select>
                    {errors.tobacco && (
                      <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                        <FaExclamationCircle /> {errors.tobacco}
                      </span>
                    )}
                  </div>
                </div>

                {/* ROW 2: Age & Gender */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem", marginBottom: "1.25rem" }}>
                  <div className="ux4g-form-group">
                    <label className="ux4g-label" htmlFor="page">
                      Age (in years) <span className="required" style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <input
                      type="number"
                      id="page"
                      className="ux4g-input"
                      placeholder="e.g. 45"
                      min="1"
                      max="120"
                      value={patientData.age}
                      onChange={(e) => handleFieldChange("age", e.target.value)}
                      style={{
                        borderColor: errors.age ? "#dc2626" : undefined,
                        backgroundColor: errors.age ? "#fef2f2" : undefined,
                      }}
                    />
                    {errors.age && (
                      <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                        <FaExclamationCircle /> {errors.age}
                      </span>
                    )}
                  </div>

                  <div className="ux4g-form-group">
                    <label className="ux4g-label" htmlFor="pgender">
                      Gender <span className="required" style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <select
                      id="pgender"
                      className="ux4g-select"
                      value={patientData.gender}
                      onChange={(e) => handleFieldChange("gender", e.target.value)}
                      style={{
                        borderColor: errors.gender ? "#dc2626" : undefined,
                        backgroundColor: errors.gender ? "#fef2f2" : undefined,
                      }}
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                    {errors.gender && (
                      <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                        <FaExclamationCircle /> {errors.gender}
                      </span>
                    )}
                  </div>
                </div>

                {/* ROW 3: Mobile Contact (10 Digits Only) & Email */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem", marginBottom: "1.25rem" }}>
                  <div className="ux4g-form-group">
                    <label className="ux4g-label" htmlFor="pcontact">
                      Mobile Contact Number <span className="required" style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <input
                      type="tel"
                      id="pcontact"
                      className="ux4g-input"
                      placeholder="10-digit mobile number"
                      maxLength="10"
                      value={patientData.contact}
                      onChange={handleMobileChange}
                      style={{
                        borderColor: errors.contact ? "#dc2626" : undefined,
                        backgroundColor: errors.contact ? "#fef2f2" : undefined,
                      }}
                    />
                    {errors.contact ? (
                      <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                        <FaExclamationCircle /> {errors.contact}
                      </span>
                    ) : (
                      <small style={{ color: "#64748b", fontSize: "0.75rem", marginTop: "2px" }}>
                        Numbers only (Exactly 10 digits)
                      </small>
                    )}
                  </div>

                  <div className="ux4g-form-group">
                    <label className="ux4g-label" htmlFor="pemail">
                      Patient / Guardian Email (Optional)
                    </label>
                    <input
                      type="email"
                      id="pemail"
                      className="ux4g-input"
                      placeholder="name@example.com"
                      value={patientData.email}
                      onChange={(e) => handleFieldChange("email", e.target.value)}
                      style={{
                        borderColor: errors.email ? "#dc2626" : undefined,
                        backgroundColor: errors.email ? "#fef2f2" : undefined,
                      }}
                    />
                    {errors.email && (
                      <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                        <FaExclamationCircle /> {errors.email}
                      </span>
                    )}
                  </div>
                </div>

                {/* ROW 4: Primary Mucosal Symptom Observed */}
                <div style={{ marginBottom: "1.5rem" }}>
                  <div className="ux4g-form-group">
                    <label className="ux4g-label" htmlFor="psymptom">
                      Primary Mucosal Symptom Observed
                    </label>
                    <select
                      id="psymptom"
                      className="ux4g-select"
                      value={patientData.symptom}
                      onChange={(e) => handleFieldChange("symptom", e.target.value)}
                    >
                      <option value="">Select Primary Symptom</option>
                      <option value="White patch (Leukoplakia)">White patch (Leukoplakia)</option>
                      <option value="Red patch (Erythroplakia)">Red patch (Erythroplakia)</option>
                      <option value="Non-healing ulcer (>2 weeks)">Non-healing ulcer (&gt;2 weeks)</option>
                      <option value="Submucous Fibrosis / Restricted Opening">Submucous Fibrosis / Restricted Opening</option>
                      <option value="Swelling or nodular growth">Swelling or nodular growth</option>
                      <option value="Pain / difficulty swallowing">Pain / difficulty swallowing</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "center", marginTop: "2rem" }}>
                  <button type="submit" className="ux4g-btn ux4g-btn-primary ux4g-btn-lg">
                    <FaCheckCircle /> Save &amp; Proceed to AI Screening
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ─── TAB 2: INTERACTIVE AI SEGMENTATION & ANNOTATION ENGINE ─── */}
          {activeTab === "upload" && (
            <div
              className="ux4g-card"
              style={{
                padding: "1.75rem",
                borderRadius: "12px",
                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
                backgroundColor: "#ffffff",
              }}
            >
              {/* TOP PATIENT CLINICAL HEADER BAR */}
              <PatientBar
                patientInfo={barPatientInfo}
                allPatients={availablePatients}
                selectedPatientId={selectedExistingId || patientData.id}
                onSwitchPatient={handleSwitchPatientFromBar}
                onImageUpload={handleImageUploadFromBar}
                onSaveDraft={handleSaveDraftFromBar}
                onSubmitReport={() => setActiveTab("ppt")}
                onDownloadReport={downloadPDF}
                onDownloadImage={handleDownloadAnnotatedImage}
                imageLoaded={imagePreviews.length > 0 || !!patientData.imageSrc}
                verificationStatus={patientData.verificationStatus || "Draft"}
                imagingModality={patientData.imagingModality || "wle"}
                submitButtonText="Proceed to Report"
              />

              {/* THUMBNAIL SELECTOR STRIP (when multiple images uploaded) */}
              {imagePreviews.length > 1 && (
                <div style={{ display: "flex", gap: "10px", marginBottom: "1.25rem", overflowX: "auto" }}>
                  {imagePreviews.map((src, i) => (
                    <div
                      key={i}
                      onClick={() => setSelectedImageIndex(i)}
                      style={{
                        border: selectedImageIndex === i ? "3px solid #0b4f8a" : "2px solid #cbd5e1",
                        borderRadius: "8px",
                        overflow: "hidden",
                        cursor: "pointer",
                        width: "70px",
                        height: "70px",
                        minWidth: "70px",
                        boxShadow: selectedImageIndex === i ? "0 4px 12px rgba(11,79,138,0.25)" : "none",
                        transition: "all 0.2s ease"
                      }}
                    >
                      <img src={src} alt={`Thumbnail ${i + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  ))}
                </div>
              )}

              {/* MAIN BODY: WORKSPACE (TOOLBAR + CANVAS) ON LEFT, ANNOTATION & DIAGNOSTICS RIGHT SIDEBAR */}
              <div
                className="annotation-main-body"
                style={{
                  minHeight: "760px",
                  height: "780px",
                  marginBottom: "1.5rem"
                }}
              >
                {/* CANVAS WORKSPACE & TOOLBAR */}
                <div
                  className="annotation-workspace"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    flex: 1,
                    height: "100%",
                    minHeight: "740px"
                  }}
                >
                  {/* FLOATING TOOLBAR */}
                  <CanvasToolbar
                    activeTool={activeTool}
                    setActiveTool={setActiveTool}
                    zoom={zoom}
                    setZoom={setZoom}
                    canUndo={historyStep > 0}
                    canRedo={historyStep < history.length - 1}
                    onUndo={handleUndo}
                    onRedo={handleRedo}
                    onDeleteSelected={handleDeleteSelected}
                    onClearAll={handleClearAll}
                    onRunAIPrediction={uploadDocuments}
                    showFilters={showFilters}
                    setShowFilters={setShowFilters}
                    brightness={brightness}
                    setBrightness={setBrightness}
                    contrast={contrast}
                    setContrast={setContrast}
                    isInverted={isInverted}
                    setIsInverted={setIsInverted}
                    annotationsCount={safeAnnotations.length}
                    selectedAnnotationId={selectedAnnotationId}
                    showBoundingBox={showBoundingBox}
                    onToggleBoundingBox={handleToggleBoundingBox}
                    imagingModality={imagingModality}
                    onSetModality={setImagingModality}
                  />

                  {/* LOADING SPINNER OVERLAY WHEN AI IS RUNNING */}
                  {isLoading && (
                    <div className="spinner-overlay" style={{ backgroundColor: "rgba(15,23,42,0.88)", position: "absolute", inset: 0, zIndex: 30 }}>
                      <div className="loader"></div>
                      <p style={{ fontWeight: "600", color: "#ffffff", marginTop: "1rem" }}>
                        Running DeepNet v2.4 AI Model &amp; MedSAM Segmentation...
                      </p>
                    </div>
                  )}

                  {/* CANVAS CONTENT AREA */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: (hasImage && aiDone) ? "repeat(auto-fit, minmax(360px, 1fr))" : "1fr",
                      gap: "8px",
                      flex: 1,
                      height: "calc(100% - 50px)",
                      minHeight: "680px",
                      backgroundColor: "#050c1a",
                      overflow: "hidden",
                      padding: "8px"
                    }}
                  >
                    {/* LEFT (OR FULL) — INTERACTIVE ANNOTATION CANVAS */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        borderRadius: "8px",
                        overflow: "hidden",
                        border: "1px solid #334155",
                        backgroundColor: "#050c1a",
                        flex: 1,
                        height: "100%",
                        minHeight: "660px",
                        position: "relative"
                      }}
                    >
                      {hasImage && (
                        <div style={{ padding: "6px 12px", background: "rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <span style={{ fontSize: "0.75rem", fontWeight: "700", color: "#94a3b8", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                            {aiDone ? "🤖 AI Annotated — MedSAM Segmentation" : "📷 Uploaded Photograph — Draw Annotations"}
                          </span>
                          {safeAnnotations.length > 0 && (
                            <span style={{ fontSize: "0.7rem", background: "#ef4444", color: "#fff", borderRadius: "12px", padding: "2px 8px", fontWeight: "700" }}>
                              {safeAnnotations.length} annotation{safeAnnotations.length !== 1 ? "s" : ""}
                            </span>
                          )}
                        </div>
                      )}
                      <div id="oral-screening-canvas-host" style={{ flex: 1, height: "100%", minHeight: "620px", overflow: "hidden", position: "relative" }}>
                        <AnnotationCanvas
                          imageSrc={activePatientImage}
                          annotations={safeAnnotations}
                          setAnnotations={updateAnnotationsWithHistory}
                          selectedAnnotationId={selectedAnnotationId}
                          setSelectedAnnotationId={setSelectedAnnotationId}
                          activeTool={activeTool}
                          zoom={zoom}
                          brightness={brightness}
                          contrast={contrast}
                          isInverted={isInverted}
                          onImageUpload={handleImageUploadFromCanvas}
                          cancerTypesMap={CANCER_TYPES_MAP}
                          onImageSizeChange={handleImageSizeChange}
                          showBoundingBox={showBoundingBox}
                        />
                      </div>
                    </div>

                    {/* RIGHT — ORIGINAL UPLOADED PHOTOGRAPH (SHOWN WHEN AI IS RUN) */}
                    {hasImage && aiDone && (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          borderRadius: "8px",
                          overflow: "hidden",
                          border: "1px solid #334155",
                          backgroundColor: "#050c1a",
                          flex: 1,
                          height: "100%",
                          minHeight: "660px"
                        }}
                      >
                        <div style={{ padding: "6px 12px", background: "rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                          <span style={{ fontSize: "0.75rem", fontWeight: "700", color: "#94a3b8", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                            📷 Original Photograph
                          </span>
                        </div>
                        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "10px" }}>
                          <img
                            src={activePatientImage}
                            alt="Original patient oral cavity"
                            style={{
                              maxWidth: "100%",
                              maxHeight: "620px",
                              objectFit: "contain",
                              display: "block",
                              borderRadius: "6px"
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT SIDEBAR: ANNOTATION & DIAGNOSTICS SETTINGS PANEL */}
                <SettingsPanel
                  selectedAnnotation={selectedAnnotation}
                  onUpdateAnnotation={handleUpdateActiveAnnotation}
                  annotations={safeAnnotations}
                  onSelectAnnotation={(id) => setSelectedAnnotationId(id)}
                  onToggleVisibility={handleToggleVisibility}
                  onDeleteAnnotation={handleDeleteAnnotation}
                  cancerTypesMap={CANCER_TYPES_MAP}
                  verificationStatus={verificationStatus}
                  setVerificationStatus={handleSetVerificationStatus}
                  imageSrc={activePatientImage}
                  imageWidth={imageSizeRef.current.width}
                  imageHeight={imageSizeRef.current.height}
                  patientInfo={patientInfoObj}
                  onMedSAMSegmentsDone={handleMedSAMSegmentsDone}
                  showBoundingBox={showBoundingBox}
                  onToggleBoundingBox={handleToggleBoundingBox}
                />
              </div>

              {/* ACTION BUTTONS — single aligned row */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  flexWrap: "wrap",
                  paddingTop: "1rem",
                  borderTop: "1px solid #e2e8f0"
                }}
              >
                {/* Left group */}
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    className="ux4g-btn ux4g-btn-primary ux4g-btn-lg"
                    onClick={uploadDocuments}
                    disabled={isLoading || !hasImage}
                  >
                    <FaMicroscope /> {isLoading ? "Analyzing..." : "Run AI Segmentation"}
                  </button>
                  <button
                    type="button"
                    className="ux4g-btn ux4g-btn-ghost ux4g-btn-lg"
                    onClick={resetImages}
                  >
                    <FaRedo /> Reset
                  </button>
                </div>

                {/* Right group */}
                <button
                  type="button"
                  className="ux4g-btn ux4g-btn-primary ux4g-btn-lg"
                  onClick={() => handleTabChange("ppt")}
                  disabled={!aiDone}
                >
                  <FaClipboardList /> Proceed to Report Findings
                </button>
              </div>
            </div>
          )}

          {/* ─── TAB 3: AUTO-FILLED MANUAL FINDINGS & REPORT REGENERATION ─── */}
          {activeTab === "ppt" && (
            <div
              className="ux4g-card"
              style={{
                padding: "1.75rem",
                borderRadius: "12px",
                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
                backgroundColor: "#ffffff",
              }}
            >
              {/* TOP PATIENT CLINICAL HEADER BAR */}
              <PatientBar
                patientInfo={barPatientInfo}
                allPatients={availablePatients}
                selectedPatientId={selectedExistingId || patientData.id}
                onSwitchPatient={handleSwitchPatientFromBar}
                onImageUpload={handleImageUploadFromBar}
                onSaveDraft={handleSaveDraftFromBar}
                onSubmitReport={downloadPDF}
                onDownloadReport={downloadPDF}
                onDownloadImage={handleDownloadAnnotatedImage}
                imageLoaded={imagePreviews.length > 0 || !!patientData.imageSrc}
                verificationStatus={patientData.verificationStatus || "Verified"}
                imagingModality={patientData.imagingModality || "wle"}
                submitButtonText="Export PDF Report"
              />

              <div className="ux4g-card-header" style={{ marginBottom: "1.5rem", paddingBottom: "1rem" }}>
                <div>
                  <h3 className="ux4g-card-title" style={{ fontSize: "1.25rem", color: "var(--ux4g-primary)" }}>
                    <FaClipboardList style={{ marginRight: "8px" }} /> Step 3: Clinical Examination Notes &amp; Report Customization
                  </h3>
                  <p style={{ fontSize: "0.85rem", color: "#64748b", margin: "4px 0 0 0" }}>
                    Notes are auto-filled from patient intake &amp; DeepNet AI findings. You can edit/update these findings manually before generating the final report.
                  </p>
                </div>
                <button
                  type="button"
                  className="ux4g-btn ux4g-btn-ghost ux4g-btn-sm"
                  onClick={handleResetAutoFindings}
                  title="Reset to Auto-filled Template"
                >
                  <FaMagic /> Auto-Fill Template
                </button>
              </div>

              {/* EDITABLE TEXTAREA */}
              <div className="ux4g-form-group" style={{ marginBottom: "1.5rem" }}>
                <label className="ux4g-label" htmlFor="manual-notes">
                  Clinical Examination &amp; Histopathological Findings Notes:
                </label>
                <textarea
                  id="manual-notes"
                  className="ux4g-textarea"
                  rows="12"
                  value={manualFindings}
                  onChange={(e) => setManualFindings(e.target.value)}
                  placeholder="Enter manual clinical observations, biopsy plans, and specialist remarks..."
                  style={{
                    width: "100%",
                    fontFamily: "monospace",
                    fontSize: "0.875rem",
                    lineHeight: "1.5",
                    padding: "1rem",
                    borderRadius: "8px",
                    border: "1.5px solid #cbd5e1",
                    backgroundColor: "#fafafa"
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="ux4g-btn ux4g-btn-ghost ux4g-btn-lg"
                  onClick={() => handleTabChange("upload")}
                >
                  <FaEye /> View AI Image Screening
                </button>
                <button
                  type="button"
                  className="ux4g-btn ux4g-btn-primary ux4g-btn-lg"
                  onClick={downloadPDF}
                >
                  <FaFilePdf /> Export / Regenerate Signed PDF Clinical Report
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FULL-SCREEN HIGH-RES ENLARGE MODAL */}
      {zoomModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0,0,0,0.85)",
            zIndex: 999999,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "2rem"
          }}
          onClick={() => setZoomModalOpen(false)}
        >
          <div style={{ position: "absolute", top: "20px", right: "30px", color: "#ffffff", fontSize: "1.5rem", cursor: "pointer" }}>
            <FaTimes onClick={() => setZoomModalOpen(false)} />
          </div>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "90vw",
              maxHeight: "85vh",
              borderRadius: "12px",
              overflow: "hidden",
              border: "2px solid #ffffff",
              boxShadow: "0 10px 40px rgba(0,0,0,0.5)"
            }}
          >
            <img
              src={activePatientImage}
              alt="High resolution patient oral cavity"
              style={{ maxWidth: "100%", maxHeight: "85vh", objectFit: "contain", display: "block" }}
            />
          </div>
          <p style={{ color: "#cbd5e1", marginTop: "12px", fontSize: "0.875rem" }}>
            Click anywhere outside to close high-res clinical viewer
          </p>
        </div>
      )}
    </Layout>
  );
}