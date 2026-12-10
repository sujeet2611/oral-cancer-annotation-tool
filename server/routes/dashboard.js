const express = require("express");
const pool = require("../db");
const { authRequired } = require("../middleware/auth");
const { getPatientsFallback, getReportsFallback } = require("../fallbackStorage");

const router = express.Router();

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const parseAnnotations = (raw) => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const parseRecordDate = (dateStr, createdAt) => {
  if (dateStr && typeof dateStr === "string") {
    const clean = dateStr.trim();
    const iso = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    }
    const dmy = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dmy) {
      return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    }
    const parsed = new Date(clean);
    if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() >= 2020) {
      return parsed;
    }
  }
  if (createdAt) {
    const num = Number(createdAt);
    if (!Number.isNaN(num) && num > 1000000000000) {
      const d = new Date(num);
      if (!Number.isNaN(d.getTime()) && d.getFullYear() >= 2020) return d;
    }
  }
  return null;
};

const buildMonthlyTrend = (patients, now = new Date()) => {
  const buckets = new Map();

  const ensureBucket = (year, monthIndex) => {
    const key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        name: `${MONTH_NAMES[monthIndex]} '${String(year).slice(-2)}`,
        Patients: 0,
        HighRisk: 0
      });
    }
    return buckets.get(key);
  };

  patients.forEach((p) => {
    const d = parseRecordDate(p.examDate || p.date, p.createdAt) || now;
    const bucket = ensureBucket(d.getFullYear(), d.getMonth());
    bucket.Patients += 1;
    const isHighRisk = Boolean(
      p.riskCategory && String(p.riskCategory).toLowerCase().includes("high")
    );
    if (isHighRisk) {
      bucket.HighRisk += 1;
    }
  });

  // Fill any missing months from the earliest 2026 activity (or recent 5 months) up to current month
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const startMonth = Math.max(0, curMonth - 4);
  for (let m = startMonth; m <= curMonth; m += 1) {
    ensureBucket(curYear, m);
  }

  return Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key));
};

router.get("/", authRequired, async (req, res) => {
  try {
    let patients = [];
    let reports = [];
    let datasetImagesCount = 0;

    try {
      const [pRows] = await pool.query(
        "SELECT id, risk_category, cancer_type, ai_confidence, exam_date, verification_status, annotations, created_at FROM patients"
      );
      if (Array.isArray(pRows) && pRows.length > 0) {
        patients = pRows.map((row) => ({
          id: row.id,
          riskCategory: row.risk_category || "",
          cancerType: row.cancer_type || "",
          aiConfidence: row.ai_confidence !== null && row.ai_confidence !== undefined ? Number(row.ai_confidence) : null,
          examDate: row.exam_date || "",
          verificationStatus: row.verification_status || "Draft",
          annotations: parseAnnotations(row.annotations),
          createdAt: row.created_at
        }));
      }
    } catch (err) {
      console.warn("[dashboard] MySQL patients query failed, using fallback:", err.message);
    }

    if (patients.length === 0) {
      const fb = getPatientsFallback();
      patients = fb.map((p) => ({
        id: p.id,
        riskCategory: p.riskCategory || p.risk_category || "",
        cancerType: p.cancerType || p.cancer_type || "",
        aiConfidence: p.aiConfidence ?? p.ai_confidence ?? null,
        examDate: p.date || p.examDate || p.exam_date || "",
        verificationStatus: p.verificationStatus || p.verification_status || "Draft",
        annotations: parseAnnotations(p.annotations),
        createdAt: p.createdAt || p.created_at
      }));
    }

    try {
      const [rRows] = await pool.query("SELECT id, patient_id, status, created_at FROM reports");
      if (Array.isArray(rRows)) {
        reports = rRows.map((r) => ({
          id: r.id,
          patientId: r.patient_id,
          status: r.status || "Final",
          createdAt: r.created_at
        }));
      }
    } catch (err) {
      console.warn("[dashboard] MySQL reports query failed, using fallback:", err.message);
      reports = getReportsFallback();
    }

    if (reports.length === 0) {
      const fbReports = getReportsFallback();
      if (Array.isArray(fbReports) && fbReports.length > 0) {
        reports = fbReports;
      }
    }

    try {
      const [imgRows] = await pool.query("SELECT COUNT(*) AS cnt FROM dataset_images");
      datasetImagesCount = Number(imgRows?.[0]?.cnt || 0);
    } catch {
      datasetImagesCount = 0;
    }

    const totalPatients = patients.length;
    const totalAiScreenings =
      patients.filter(
        (p) => (Array.isArray(p.annotations) && p.annotations.length > 0) || p.aiConfidence !== null || Boolean(p.cancerType)
      ).length + datasetImagesCount;

    const highRiskCount = patients.filter(
      (p) => p.riskCategory && String(p.riskCategory).toLowerCase().includes("high")
    ).length;

    const verifiedPatientIds = new Set(
      patients.filter((p) => p.verificationStatus === "Verified").map((p) => p.id)
    );
    const verifiedReportRows = reports.filter((r) => r.status === "Verified");
    verifiedReportRows.forEach((r) => {
      if (r.patientId) verifiedPatientIds.add(r.patientId);
    });
    const verifiedReportsCount = Math.max(verifiedReportRows.length, verifiedPatientIds.size);

    const monthlyTrend = buildMonthlyTrend(patients);

    res.json({
      totalPatients,
      totalAiScreenings,
      highRiskCount,
      verifiedReportsCount,
      monthlyTrend,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error("[dashboard] Failed to compute dashboard summary:", err.message);
    res.status(500).json({ message: "Failed to load dashboard metrics" });
  }
});

module.exports = router;
