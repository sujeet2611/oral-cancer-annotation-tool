const express = require("express");
const pool = require("../db");
const { authRequired } = require("../middleware/auth");
const {
  getReportsFallback,
  saveReportFallback,
  deleteReportFallback
} = require("../fallbackStorage");

const router = express.Router();

const toApi = (row) => ({
  id: row.id,
  patientId: row.patient_id,
  patientName: row.patient_name || "",
  type: row.type || "Oral Lesion Biopsy / Screening",
  cancerType: row.cancer_type || "",
  riskCategory: row.risk_category || "",
  confidence: row.confidence ? Number(row.confidence) : null,
  imagingModality: row.imaging_modality || "wle",
  author: row.author || "Clinical AI System",
  summary: row.summary || "",
  findings: row.findings || row.summary || "",
  recommendation: row.recommendation || "",
  status: row.status || "Final",
  createdAt: Number(row.created_at) || Date.now()
});

router.get("/", authRequired, async (req, res) => {
  try {
    const { patientId } = req.query;
    try {
      const [rows] = patientId
        ? await pool.query("SELECT * FROM reports WHERE patient_id = ? ORDER BY created_at DESC", [patientId])
        : await pool.query("SELECT * FROM reports ORDER BY created_at DESC");
      if (rows && rows.length > 0) {
        return res.json(rows.map(toApi));
      }
    } catch (err) {
      console.warn("[reports] MySQL query failed, using fallback store:", err.message);
    }
    const fallbackReports = getReportsFallback();
    const filtered = patientId
      ? fallbackReports.filter((r) => String(r.patientId) === String(patientId))
      : fallbackReports;
    res.json(filtered.map(toApi));
  } catch (err) {
    console.error("reports list error:", err.message);
    res.status(500).json({ message: "Failed to load reports" });
  }
});

router.post("/", authRequired, async (req, res) => {
  try {
    const r = req.body;
    if (!r.id || !r.patientId) return res.status(400).json({ message: "id and patientId are required" });

    const normalized = {
      id: r.id,
      patient_id: r.patientId,
      patient_name: r.patientName || "",
      type: r.type || "Oral Lesion Biopsy / Screening",
      cancer_type: r.cancerType || "",
      risk_category: r.riskCategory || "",
      confidence: r.confidence ? Number(r.confidence) : null,
      imaging_modality: r.imagingModality || "wle",
      author: r.author || "Clinical AI System",
      summary: r.summary || r.findings || "",
      findings: r.findings || r.summary || "",
      recommendation: r.recommendation || "",
      status: r.status || "Final",
      created_at: r.createdAt || Date.now()
    };

    saveReportFallback(toApi(normalized));

    try {
      await pool.query(
        `INSERT INTO reports (id, patient_id, patient_name, type, cancer_type, risk_category, confidence, imaging_modality, author, summary, findings, recommendation, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          patient_name=VALUES(patient_name), type=VALUES(type), cancer_type=VALUES(cancer_type),
          risk_category=VALUES(risk_category), confidence=VALUES(confidence), imaging_modality=VALUES(imaging_modality),
          author=VALUES(author), summary=VALUES(summary), findings=VALUES(findings),
          recommendation=VALUES(recommendation), status=VALUES(status)`,
        [
          normalized.id, normalized.patient_id, normalized.patient_name, normalized.type,
          normalized.cancer_type, normalized.risk_category, normalized.confidence, normalized.imaging_modality,
          normalized.author, normalized.summary, normalized.findings, normalized.recommendation,
          normalized.status, normalized.created_at
        ]
      );
      const [rows] = await pool.query("SELECT * FROM reports WHERE id = ?", [r.id]);
      if (rows && rows[0]) return res.status(201).json(toApi(rows[0]));
    } catch (err) {
      console.warn("[reports] MySQL save error, saved to fallback JSON store:", err.message);
    }

    res.status(201).json(toApi(normalized));
  } catch (err) {
    console.error("report create error:", err.message);
    res.status(500).json({ message: "Failed to save report" });
  }
});

router.delete("/:id", authRequired, async (req, res) => {
  try {
    deleteReportFallback(req.params.id);
    try {
      await pool.query("DELETE FROM reports WHERE id = ?", [req.params.id]);
    } catch (err) {
      console.warn("[reports] MySQL delete warning:", err.message);
    }
    res.json({ success: true });
  } catch (err) {
    console.error("report delete error:", err.message);
    res.status(500).json({ message: "Failed to delete report" });
  }
});

module.exports = router;
