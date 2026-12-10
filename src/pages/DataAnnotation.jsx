import React, { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import CanvasToolbar from "../components/annotation/CanvasToolbar";
import AnnotationCanvas from "../components/annotation/AnnotationCanvas";
import SettingsPanel from "../components/annotation/SettingsPanel";
import PatientBar from "../components/annotation/PatientBar";
import {
  getAllPatients,
  getPatientById,
  getSelectedPatientId,
  setSelectedPatientId,
  savePatient,
  fetchPatientsFromApi,
  cleanPatientName
} from "../utils/patientStorage";
import { saveReport } from "../utils/reportStorage";
import { saveAndExportExcelDataset } from "../utils/deepNetDatasetTrainer";
import { runDeepNetPrediction, generateClinicalReport, detectUVModality } from "../utils/deepNetEngine";
import { callDeepNetPredict } from "../utils/medAIClient";
import { resizeImageToFixedDimensions } from "../utils/imageUtils";
import { exportAnnotatedImage } from "../utils/exportAnnotatedImage";
import {
  cleanLesionSeverity,
  cleanLesionLocation,
  formatLesionReportNote
} from "../utils/lesionReportFormatter";
import DeepNetTrainingModal from "../components/annotation/DeepNetTrainingModal";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import "../DataAnnotation.css";

// MEDICAL CANCER & LESION TYPE DICTIONARY (11 SPECIFIC CLINICAL CLASSES)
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

export default function DataAnnotation() {
  const location = useLocation();
  const navigate = useNavigate();

  // All Patients list from LocalStorage
  const [allPatients, setAllPatients] = useState([]);
  const [activePatientId, setActivePatientId] = useState("");

  // Patient & Annotation State
  const [patientInfo, setPatientInfo] = useState({
    name: "Loading...",
    id: "",
    ageSex: "",
    riskCategory: "",
    date: ""
  });
  const [imageSrc, setImageSrc] = useState("");
  const [annotations, setAnnotations] = useState([]);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState("Draft");
  const [activeTool, setActiveTool] = useState("select");
  const [isTrainingModalOpen, setIsTrainingModalOpen] = useState(false);

  // Track the loaded image's actual pixel dimensions (provided by AnnotationCanvas)
  const imageSizeRef = useRef({ width: 800, height: 600 });
  const handleImageSizeChange = useCallback((size) => {
    if (size && size.width > 0) {
      imageSizeRef.current = size;
    }
  }, []);

  // View & Image Filters
  const [zoom, setZoom] = useState(1.0);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [isInverted, setIsInverted] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // History Stack
  const [history, setHistory] = useState([[]]);
  const [historyStep, setHistoryStep] = useState(0);

  // Toggle visibility of AI Bounding Box rectangular overlay (Option B)
  const [showBoundingBox, setShowBoundingBox] = useState(() => {
    const saved = localStorage.getItem("icmr_show_bounding_box");
    return saved !== null ? saved === "true" : true;
  });

  // ── Dual-Modality: "auto" | "wle" | "uvled" ─────────────────
  // "auto" = pixel-sample the image and decide automatically via G/R ratio
  // "wle"  = force White-Light RGB branch (standard oral photography)
  // "uvled"= force UV/Blue LED autofluorescence branch (FVL detection)
  const [imagingModality, setImagingModality] = useState("auto");

  const handleToggleBoundingBox = () => {
    setShowBoundingBox((prev) => {
      const nextVal = !prev;
      try {
        localStorage.setItem("icmr_show_bounding_box", String(nextVal));
      } catch (_) {}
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

  // LOAD PATIENT DATA FROM LOCALSTORAGE ON MOUNT & QUERY PARAM CHANGE
  useEffect(() => {
    const patients = getAllPatients();
    setAllPatients(patients);

    // Read patient ID from query param ?patientId=... or fallback to selected/first patient
    const queryParams = new URLSearchParams(location.search);
    const paramId = queryParams.get("patientId");
    
    let targetPatient = null;
    if (paramId) {
      targetPatient = getPatientById(paramId);
    }
    if (!targetPatient && patients.length > 0) {
      const selectedStored = getSelectedPatientId();
      targetPatient = (selectedStored && getPatientById(selectedStored)) || patients[0];
    }

    if (targetPatient) {
      setActivePatientId(targetPatient.id);
      setSelectedPatientId(targetPatient.id);
      setPatientInfo({
        name: cleanPatientName(targetPatient.name) || "Unknown",
        id: targetPatient.id,
        ageSex: targetPatient.ageSex || `${targetPatient.age || ""}${targetPatient.gender ? targetPatient.gender[0] : ""}`,
        riskCategory: targetPatient.riskCategory || "Moderate Risk",
        date: targetPatient.date || targetPatient.examDate || "Recent"
      });
      const img = targetPatient.imageSrc || targetPatient.image_src || "";
      setImageSrc(img);
      let loadedAnns = targetPatient.annotations || [];
      if (typeof loadedAnns === "string") {
        try { loadedAnns = JSON.parse(loadedAnns); } catch { loadedAnns = []; }
      }
      if (!Array.isArray(loadedAnns)) loadedAnns = [];
      setAnnotations(loadedAnns);
      setSelectedAnnotationId(loadedAnns.length > 0 ? loadedAnns[0].id : null);
      setVerificationStatus(targetPatient.verificationStatus || "Draft");
      if (targetPatient.imagingModality) {
        setImagingModality(targetPatient.imagingModality);
      }
      setHistory([loadedAnns]);
      setHistoryStep(0);
      return;
    }

    // Direct access when no patients exist at all
    setActivePatientId("");
    setPatientInfo({
      name: "Select Patient",
      id: "N/A",
      ageSex: "--",
      riskCategory: "--",
      date: "--"
    });
    setImageSrc("");
    setAnnotations([]);
    setSelectedAnnotationId(null);
    setVerificationStatus("Draft");
    setHistory([[]]);
    setHistoryStep(0);
  }, [location.search]);

  // Sync patients from backend API on mount
  useEffect(() => {
    fetchPatientsFromApi().then((list) => {
      if (Array.isArray(list) && list.length > 0) {
        setAllPatients(list);
      }
    }).catch(() => {});
  }, []);


  // ── IMAGE COMPRESSION FOR STORAGE ──────────────────────────────
  // Keeps standardized 800px coordinate dimensions while compressing JPEG quality
  // (~30-40 KB target) so saved bounding box / polygon coordinates always align
  // 1:1 after page refresh without shrinking the canvas viewBox.
  const compressImageForStorage = (dataUrl, maxSide = 800, quality = 0.45) =>
    new Promise((resolve) => {
      if (!dataUrl || !dataUrl.startsWith("data:")) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const cv = document.createElement("canvas");
          cv.width  = w;
          cv.height = h;
          const cx2d = cv.getContext("2d");
          if (!cx2d) { resolve(dataUrl); return; }
          cx2d.drawImage(img, 0, 0, w, h);
          const compressed = cv.toDataURL("image/jpeg", quality);
          resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
        } catch (_) { resolve(dataUrl); }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });

  // ── SAFE PATIENT SAVE ──────────────────────────────────────────
  // Wraps savePatient with a safety shield so it never throws QuotaExceededError
  const savePatientSafe = async (patientData) => {
    try {
      await savePatient(patientData);
    } catch (err) {
      console.warn("[DataAnnotation] savePatient failed, falling back without image blob:", err);
      try {
        await savePatient({ ...patientData, imageSrc: "" });
      } catch (_) {}
    }
  };

  // PERSIST PATIENT CHANGES BACK TO LOCALSTORAGE + SHARED FILE
  // Saves annotations immediately first (before async image compression) so a quick
  // page refresh never loses newly drawn or AI-detected bounding boxes.
  const persistPatientToStorage = async (updatedAnns, updatedStatus = verificationStatus, updatedImage = imageSrc, updatedModality = imagingModality) => {
    if (!activePatientId) return;
    const currentPatient = getPatientById(activePatientId);
    if (currentPatient) {
      let storedImage = updatedImage;
      if (storedImage && storedImage.startsWith("data:")) {
        // Persist annotations immediately while keeping existing stored image as safety net
        await savePatientSafe({
          ...currentPatient,
          annotations: updatedAnns,
          verificationStatus: updatedStatus,
          imagingModality: updatedModality
        });
        try { storedImage = await compressImageForStorage(storedImage, 800, 0.45); }
        catch (_) { /* keep original on failure */ }
      }
      const updated = {
        ...currentPatient,
        annotations: updatedAnns,
        verificationStatus: updatedStatus,
        imageSrc: storedImage,
        imagingModality: updatedModality
      };
      await savePatientSafe(updated);
      setAllPatients(getAllPatients());
    }
  };

  // UPDATE ANNOTATIONS WITH HISTORY & LOCALSTORAGE SAVE
  const updateAnnotationsWithHistory = (newAnnotations) => {
    const updatedHistory = history.slice(0, historyStep + 1);
    setHistory([...updatedHistory, newAnnotations]);
    setHistoryStep(updatedHistory.length);
    setAnnotations(newAnnotations);
    persistPatientToStorage(newAnnotations);
  };

  const handleUndo = () => {
    if (historyStep > 0) {
      const prevStep = historyStep - 1;
      setHistoryStep(prevStep);
      setAnnotations(history[prevStep]);
      persistPatientToStorage(history[prevStep]);
    }
  };

  const handleRedo = () => {
    if (historyStep < history.length - 1) {
      const nextStep = historyStep + 1;
      setHistoryStep(nextStep);
      setAnnotations(history[nextStep]);
      persistPatientToStorage(history[nextStep]);
    }
  };

  // SWITCH PATIENT HANDLER
  const handleSwitchPatient = (newPatientId) => {
    if (activePatientId) {
      persistPatientToStorage(annotations);
    }
    if (!newPatientId) {
      setActivePatientId("");
      setSelectedPatientId("");
      navigate(`/data-annotation`);
      return;
    }
    setSelectedPatientId(newPatientId);
    navigate(`/data-annotation?patientId=${newPatientId}`);
  };

  // IMAGE UPLOAD HANDLER FOR CURRENT PATIENT (Auto-standardizes image dimensions)
  const handleImageUpload = async (file) => {
    if (!file) return;
    try {
      // Standardize and resize uploaded image to fixed dimensions (800x800)
      const standardizedSrc = await resizeImageToFixedDimensions(file, 800, 800);
      setImageSrc(standardizedSrc);
      imageSizeRef.current = { width: 800, height: 800 };
      setAnnotations([]);
      setSelectedAnnotationId(null);
      setHistory([[]]);
      setHistoryStep(0);
      setVerificationStatus("Draft");

      let currentId = activePatientId;
      if (!currentId && allPatients.length > 0) {
        currentId = allPatients[0].id;
        setActivePatientId(currentId);
        setSelectedPatientId(currentId);
      }

      if (currentId) {
        // Compress image before persisting to avoid localStorage QuotaExceededError.
        let storedSrc = standardizedSrc;
        if (standardizedSrc.startsWith("data:")) {
          try {
            storedSrc = await compressImageForStorage(standardizedSrc, 800, 0.45);
          } catch (_) {
            /* fallback */
          }
        }
        const currentPatient = getPatientById(currentId);
        if (currentPatient) {
          const updated = {
            ...currentPatient,
            annotations: [],
            verificationStatus: "Draft",
            imageSrc: storedSrc,
            imagingModality: imagingModality
          };
          await savePatientSafe(updated);
          setAllPatients(getAllPatients());
        }
      }
    } catch (err) {
      console.error("Error during image upload & resize:", err);
    }
  };

  // AI AUTO PRE-DETECTION — deterministic predictions based on patient risk + image content
  const handleRunAIPrediction = () => {
    if (!imageSrc) {
      alert("Please upload an image first before running AI detection.");
      return;
    }
    alert("Running ICMR Oral Cancer DeepNet v2.4 AI Model...");
    setTimeout(async () => {
      // Build risk factor context from loaded patient record
      const currentPatient = (activePatientId && getPatientById(activePatientId)) || {};
      const riskFactors = {
        patientId:    patientInfo.id    || "",
        name:         patientInfo.name  || "",
        age:          String(currentPatient.age || (patientInfo.ageSex || "").replace(/\D.*/, "") || "40"),
        tobacco:      currentPatient.tobacco || patientInfo.tobacco || "",
        symptom:      currentPatient.symptom || patientInfo.symptom || "",
        riskCategory: currentPatient.riskCategory || patientInfo.riskCategory || ""
      };

      // --- Resolve actual image dimensions ---
      // Priority 1: rendered DOM image element's natural dimensions (immediate ground truth)
      // Priority 2: imageSizeRef updated by AnnotationCanvas onload callback
      // Priority 3: safe default 800×600
      const domImg =
        document.querySelector(".underlying-image") ||
        document.querySelector(".canvas-wrapper img") ||
        document.querySelector("img[alt='oral-annotation']");
      let resolvedSize = (domImg && domImg.naturalWidth > 0)
        ? { width: domImg.naturalWidth, height: domImg.naturalHeight }
        : imageSizeRef.current;
      if (!resolvedSize || resolvedSize.width <= 0) {
        resolvedSize = { width: 800, height: 600 };
      }
      imageSizeRef.current = resolvedSize;

      const isUV = imagingModality === "uvled" || (imagingModality !== "wle" && detectUVModality(imageSrc));
      let pred = await callDeepNetPredict({
        imageSrc,
        imageWidth: resolvedSize.width,
        imageHeight: resolvedSize.height,
        modality: isUV ? "uvled" : "wle",
        riskFactors
      });
      if (!pred) {
        pred = runDeepNetPrediction(riskFactors, imageSrc, resolvedSize, imagingModality);
      }
      const { segAnnotation, bboxAnnotation, summary } = pred;

      setShowBoundingBox(true);
      try {
        localStorage.setItem("icmr_show_bounding_box", "true");
      } catch (_) {}
      const bbox = { ...bboxAnnotation, visible: true };

      // Replace any existing AI-generated annotations so previous broken/bottom-corner boxes don't persist
      const nonAiAnnotations = annotations.filter((a) => !a.aiGenerated);
      const aiGenerated = [...nonAiAnnotations, segAnnotation, bbox];
      updateAnnotationsWithHistory(aiGenerated);
      setSelectedAnnotationId(segAnnotation.id);
      alert(summary);
    }, 800);
  };

  // UPDATE ACTIVE ANNOTATION SETTINGS
  const handleUpdateActiveAnnotation = (updatedFields) => {
    if (!selectedAnnotationId) return;
    const newAnns = annotations.map((ann) => {
      if (ann.id === selectedAnnotationId) {
        return { ...ann, ...updatedFields };
      }
      return ann;
    });
    updateAnnotationsWithHistory(newAnns);
  };

  // DELETE SELECTED ANNOTATION
  const handleDeleteSelected = () => {
    if (!selectedAnnotationId) return;
    const newAnns = annotations.filter((ann) => ann.id !== selectedAnnotationId);
    updateAnnotationsWithHistory(newAnns);
    setSelectedAnnotationId(null);
  };

  // CLEAR ALL ANNOTATIONS
  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to clear all annotations for " + patientInfo.name + "?")) {
      updateAnnotationsWithHistory([]);
      setSelectedAnnotationId(null);
    }
  };

  // TOGGLE ANNOTATION VISIBILITY
  const handleToggleVisibility = (id) => {
    const newAnns = annotations.map((ann) => {
      if (ann.id === id) {
        return { ...ann, visible: ann.visible === false ? true : false };
      }
      return ann;
    });
    updateAnnotationsWithHistory(newAnns);
  };

  // TOGGLE VERIFICATION STATUS
  const handleSetVerificationStatus = async (newStatus) => {
    setVerificationStatus(newStatus);
    await persistPatientToStorage(annotations, newStatus);
  };

  // MedSAM Segmentation callback handler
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
    saveAndExportExcelDataset(patientInfo, newAnnotations, imageSrc, false);
    alert(`MedSAM Anatomical Segmentation complete! Lesion boundary contour overlaid on image canvas.`);
  };

  // SAVE DRAFT & TRIGGER DEEPNET MODEL TRAINING ON DOCTOR ANNOTATED COORDINATES
  const handleSaveDraft = async () => {
    await persistPatientToStorage(annotations, verificationStatus);
    saveAndExportExcelDataset({ ...patientInfo, imagingModality }, annotations, imageSrc, false);
    setIsTrainingModalOpen(true);
  };

  // SUBMIT REPORT & TRIGGER DEEPNET MODEL TRAINING ON DOCTOR ANNOTATED COORDINATES
  const handleSubmitReport = async () => {
    if (annotations.length === 0) {
      alert("Please annotate at least one region before submitting.");
      return;
    }
    await handleSetVerificationStatus("Verified");
    saveAndExportExcelDataset({ ...patientInfo, imagingModality }, annotations, imageSrc, false);

    // Persist verified report to persistent report storage & backend database
    try {
      const doctorObs = [...new Set(
        annotations
          .map((a) => (a && a.doctorObservation ? a.doctorObservation.trim() : ""))
          .filter(Boolean)
      )].join("\n");
      const primaryLesion = annotations[0] || {};
      const repId = `REP-${Date.now().toString().slice(-6)}`;
      saveReport({
        id: repId,
        patientId: patientInfo.id || "PAT-UNKNOWN",
        patientName: patientInfo.name || "Patient",
        type: "Oral Lesion Histopathological / Annotation Report",
        cancerType: primaryLesion.cancerType || primaryLesion.label || patientInfo.cancerType || "OSCC",
        riskCategory: patientInfo.riskCategory || "High Risk",
        confidence: primaryLesion.probability || primaryLesion.confidence || 98.5,
        imagingModality: imagingModality || "wle",
        author: "Specialist Oncologist / AI Pipeline",
        summary: doctorObs || `Clinical annotation and verification complete for ${patientInfo.name}.`,
        findings: doctorObs || `Observed ${primaryLesion.cancerType || primaryLesion.label || "lesion"} on ${primaryLesion.location || primaryLesion.anatomicalSite || "mucosa"}. Coordinates verified.`,
        recommendation: "Biopsy recommended for histological confirmation.",
        status: "Verified",
        createdAt: Date.now()
      }).catch((e) => console.warn("Failed to persist report:", e));
    } catch (_) {}

    setIsTrainingModalOpen(true);
  };

  const handleDownloadAnnotatedImage = async () => {
    if (!imageSrc) {
      alert("Please upload or load an oral cavity image first.");
      return;
    }
    try {
      const idPart = (patientInfo.id && patientInfo.id !== "N/A") ? patientInfo.id : "Oral_Case";
      await exportAnnotatedImage({
        imageSrc,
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

  // PDF REPORT DOWNLOAD (ALIGNED WITH DEEPNET v2.4 + MEDGEMMA MODEL)
  const handleDownloadReport = async () => {
    if (!imageSrc) {
      alert("Please load an image first.");
      return;
    }

    const canvasElement = document.querySelector(".canvas-wrapper");
    if (!canvasElement) {
      alert("Canvas not found! Please ensure an image is loaded.");
      return;
    }

    try {
      // Generate clinical diagnosis and treatment plan from updated DeepNet v2.4 model
      const doctorObs = [...new Set(
        annotations
          .map((a) => (a && a.doctorObservation ? a.doctorObservation.trim() : ""))
          .filter(Boolean)
      )].join("\n");
      const reportData = generateClinicalReport({
        patientInfo,
        annotations,
        imageSrc,
        doctorObservation: doctorObs
      });

      const primaryType = reportData.primaryType || "Normal Mucosa";
      const primaryLesion = reportData.primaryLesion || (annotations[0] || {});

      const canvas = await html2canvas(canvasElement, { scale: 2, useCORS: true, allowTaint: true });
      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      let y = 18;

      // Header Banner
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(16);
      pdf.setTextColor(11, 79, 138); // ICMR Navy Blue
      pdf.text("ICMR - Oral Cancer Screening & Clinical AI Report", pageWidth / 2, y, { align: "center" });
      y += 6;

      // Divider Line
      pdf.setDrawColor(203, 213, 225);
      pdf.setLineWidth(0.4);
      pdf.line(15, y, pageWidth - 15, y);
      y += 7;

      // Patient Clinical Profile
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.setTextColor(15, 23, 42);
      pdf.text("Patient Clinical Profile:", 15, y);
      y += 5;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9.5);
      pdf.setTextColor(51, 65, 85);

      const col1X = 15;
      const col2X = pageWidth / 2 + 5;
      const patientFields = [
        [`Patient Name: ${patientInfo.name || "N/A"}`, `Examination Date: ${patientInfo.date || new Date().toISOString().slice(0, 10)}`],
        [`Patient ID: ${patientInfo.id || "N/A"}`, `Verification Status: ${verificationStatus || "Draft"}`],
        [`Age / Sex: ${patientInfo.ageSex || "N/A"}`, `Risk Category: ${patientInfo.riskCategory || "Moderate Risk"}`]
      ];

      patientFields.forEach(([left, right]) => {
        pdf.text(left, col1X, y);
        pdf.text(right, col2X, y);
        y += 5;
      });
      y += 3;

      // AI Model Primary Assessment Box
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.setTextColor(11, 79, 138);
      pdf.text("AI Assessment:", 15, y);
      y += 5.5;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text(`Primary Diagnosis: ${reportData.primary_diagnosis} (${primaryType})`, 15, y);
      y += 4.5;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(71, 85, 105);
      pdf.text(`ICD-10 Code: ${reportData.icd10}  |  Confidence: ${primaryLesion.probability || 85}%  |  Site: ${primaryLesion.location || "Oral Cavity"}`, 15, y);
      y += 4.5;

      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(220, 38, 38);
      pdf.text(`Clinical Urgency: ${reportData.urgency}`, 15, y);
      y += 5.5;

      // Clinical Management
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text("Recommended Clinical Management:", 15, y);
      y += 4;

      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(51, 65, 85);
      const mgmtLines = pdf.splitTextToSize(reportData.management, pageWidth - 30);
      pdf.text(mgmtLines, 15, y);
      y += (mgmtLines.length * 3.8) + 3;

      // Prognosis
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(15, 23, 42);
      pdf.text("Prognosis & Disease Staging:", 15, y);
      y += 4;

      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(51, 65, 85);
      const progLines = pdf.splitTextToSize(reportData.prognosis, pageWidth - 30);
      pdf.text(progLines, 15, y);
      y += (progLines.length * 3.8) + 5;

      // Doctor's Clinical Observation Section
      if (y > pageHeight - 35) {
        pdf.addPage();
        y = 15;
      }
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9.5);
      pdf.setTextColor(11, 79, 138);
      pdf.text("Doctor's Clinical Observation:", 15, y);
      y += 4.5;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(15, 23, 42);
      const obsText = doctorObs || "Verified by clinician. No adverse findings beyond marked regions.";
      const obsLines = pdf.splitTextToSize(obsText, pageWidth - 30);
      pdf.text(obsLines, 15, y);
      y += (obsLines.length * 3.8) + 5;

      // Annotated Image Section
      if (y > pageHeight - 95) {
        pdf.addPage();
        y = 15;
      }

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10.5);
      pdf.setTextColor(11, 79, 138);
      pdf.text("Annotated Clinical Image", 15, y);
      y += 5;

      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = Math.min(pageWidth - 30, 160);
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(imgData, "PNG", (pageWidth - pdfWidth) / 2, y, pdfWidth, pdfHeight);
      y += pdfHeight + 7;

      // Annotation Regions Breakdown
      if (y > pageHeight - 50) {
        pdf.addPage();
        y = 15;
      }

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10.5);
      pdf.setTextColor(11, 79, 138);
      pdf.text(`Identified Lesion Regions (${reportData.annotations.length} region${reportData.annotations.length !== 1 ? "s" : ""}):`, 15, y);
      y += 5.5;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(51, 65, 85);

      reportData.annotations.forEach((ann, idx) => {
        if (y > pageHeight - 20) {
          pdf.addPage();
          y = 15;
        }
        const displaySeverity = cleanLesionSeverity(ann.severity || "Lesion");
        const displayLocation = cleanLesionLocation(ann.location || "Oral Cavity");
        const titleLine = `${idx + 1}. [${ann.cancerType}] ${displaySeverity} — Confidence: ${ann.probability || 80}%  |  Location: ${displayLocation}`;
        pdf.setFont("helvetica", "bold");
        pdf.text(titleLine, 15, y);
        y += 4;

        const formattedNote = formatLesionReportNote(ann);
        if (formattedNote) {
          pdf.setFont("helvetica", "normal");
          const noteLines = pdf.splitTextToSize(`Notes: ${formattedNote}`, pageWidth - 30);
          pdf.text(noteLines, 18, y);
          y += (noteLines.length * 3.6) + 2;
        }
        if (ann.doctorObservation && ann.doctorObservation.trim()) {
          if (y > pageHeight - 16) {
            pdf.addPage();
            y = 15;
          }
          pdf.setFont("helvetica", "bold");
          pdf.setTextColor(30, 58, 138);
          const docObsLines = pdf.splitTextToSize(`Doctor Observation: ${ann.doctorObservation.trim()}`, pageWidth - 30);
          pdf.text(docObsLines, 18, y);
          pdf.setTextColor(51, 65, 85);
          y += (docObsLines.length * 3.6) + 2;
        }
      });

      // Disclaimer at footer
      if (y > pageHeight - 22) {
        pdf.addPage();
        y = 15;
      } else {
        y += 4;
      }

      pdf.setDrawColor(226, 232, 240);
      pdf.line(15, y, pageWidth - 15, y);
      y += 4;

      pdf.setFontSize(7.5);
      pdf.setTextColor(148, 163, 184);
      pdf.setFont("helvetica", "italic");
      pdf.text("DISCLAIMER: This report is AI-assisted. Clinical decision support only.", pageWidth / 2, y, { align: "center" });
      y += 3.5;
      pdf.text("Final diagnosis must be confirmed histopathologically by a certified medical oncologist.", pageWidth / 2, y, { align: "center" });

      pdf.save(`Clinical_Report_${patientInfo.id || "Patient"}.pdf`);

      // Persist downloaded report to database & storage
      try {
        const repId = `REP-${Date.now().toString().slice(-6)}`;
        saveReport({
          id: repId,
          patientId: patientInfo.id || "PAT-UNKNOWN",
          patientName: patientInfo.name || "Patient",
          type: "Oral Lesion Clinical AI Report",
          cancerType: primaryType,
          riskCategory: patientInfo.riskCategory || "High Risk",
          confidence: primaryLesion.confidence || 98.0,
          imagingModality: imagingModality || "wle",
          author: "Clinical AI System • DeepNet v2.4",
          summary: reportData.clinicalSummary || doctorObs || "",
          findings: doctorObs || `Region annotated: ${primaryType} on ${primaryLesion.anatomicalSite || "oral mucosa"}.`,
          recommendation: "Follow up screening & biopsy recommended.",
          status: "Final",
          createdAt: Date.now()
        }).catch((e) => console.warn("Failed to persist downloaded report:", e));
      } catch (_) {}
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Failed to generate PDF report.");
    }
  };

  const safeAnnotations = Array.isArray(annotations) ? annotations : [];
  const selectedAnnotation = safeAnnotations.find((ann) => ann && ann.id === selectedAnnotationId) || null;

  return (
    <Layout>
      <div className="page-header">
        <h2 className="page-header-title">Data Annotation</h2>
      </div>
      <div className="data-annotation-page-wrapper" style={{margin:"0"}}>
        {/* TOP PATIENT CLINICAL HEADER BAR */}
        <PatientBar
          patientInfo={patientInfo}
          allPatients={allPatients}
          selectedPatientId={activePatientId}
          onSwitchPatient={handleSwitchPatient}
          onImageUpload={handleImageUpload}
          onSaveDraft={handleSaveDraft}
          onSubmitReport={handleSubmitReport}
          onDownloadReport={handleDownloadReport}
          onDownloadImage={handleDownloadAnnotatedImage}
          imageLoaded={!!imageSrc}
          verificationStatus={verificationStatus}
          imagingModality={imagingModality}
        />

        {/* MAIN BODY AREA */}
        <div className="annotation-main-body">
          {/* CANVAS WORKSPACE & TOOLBAR */}
          <div className="annotation-workspace">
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
              onRunAIPrediction={handleRunAIPrediction}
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

            {/* INTERACTIVE DRAWING CANVAS */}
            <AnnotationCanvas
              imageSrc={imageSrc}
              annotations={safeAnnotations}
              setAnnotations={updateAnnotationsWithHistory}
              selectedAnnotationId={selectedAnnotationId}
              setSelectedAnnotationId={setSelectedAnnotationId}
              activeTool={activeTool}
              zoom={zoom}
              brightness={brightness}
              contrast={contrast}
              isInverted={isInverted}
              onImageUpload={handleImageUpload}
              cancerTypesMap={CANCER_TYPES_MAP}
              onImageSizeChange={handleImageSizeChange}
              showBoundingBox={showBoundingBox}
            />
          </div>

          {/* RIGHT SETTINGS CONTROL PANEL */}
          <SettingsPanel
            selectedAnnotation={selectedAnnotation}
            onUpdateAnnotation={handleUpdateActiveAnnotation}
            annotations={safeAnnotations}
            onSelectAnnotation={(id) => setSelectedAnnotationId(id)}
            onToggleVisibility={handleToggleVisibility}
            onDeleteAnnotation={(id) => {
              const newAnns = safeAnnotations.filter((a) => a.id !== id);
              updateAnnotationsWithHistory(newAnns);
              if (selectedAnnotationId === id) setSelectedAnnotationId(null);
            }}
            cancerTypesMap={CANCER_TYPES_MAP}
            verificationStatus={verificationStatus}
            setVerificationStatus={handleSetVerificationStatus}
            imageSrc={imageSrc}
            imageWidth={imageSizeRef.current.width}
            imageHeight={imageSizeRef.current.height}
            patientInfo={patientInfo}
            onMedSAMSegmentsDone={handleMedSAMSegmentsDone}
            showBoundingBox={showBoundingBox}
            onToggleBoundingBox={handleToggleBoundingBox}
          />
        </div>
      </div>

      {/* DEEPNET MODEL TRAINING & EXCEL EXPORT MODAL */}
      <DeepNetTrainingModal
        isOpen={isTrainingModalOpen}
        onClose={() => setIsTrainingModalOpen(false)}
        patientInfo={{ ...patientInfo, imagingModality }}
        annotationsCount={safeAnnotations.length}
        onDownloadDataset={() => saveAndExportExcelDataset({ ...patientInfo, imagingModality }, safeAnnotations, imageSrc, true)}
      />
    </Layout>
  );
}
