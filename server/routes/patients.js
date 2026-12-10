const express = require("express");
const pool = require("../db");
const { authRequired } = require("../middleware/auth");
const {
  getPatientsFallback,
  savePatientFallback,
  deletePatientFallback
} = require("../fallbackStorage");

const router = express.Router();

const cleanPatientName = (name) => {
  if (!name) return "";
  return String(name)
    .replace(/\s*\[.*?\]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const toApiPatient = (row) => {
  let anns = row.annotations;
  if (typeof anns === "string") {
    try {
      anns = JSON.parse(anns);
    } catch {
      anns = [];
    }
  }
  if (!Array.isArray(anns)) anns = [];

  return {
    id: row.id,
    name: cleanPatientName(row.name),
    age: row.age,
    gender: row.gender,
    ageSex: row.age_sex || (row.age && row.gender ? `${row.age}${row.gender.charAt(0)}` : ""),
    contact: row.contact,
    email: row.email,
    tobacco: row.tobacco,
    riskCategory: row.risk_category,
    symptoms: row.symptoms || row.symptom || "",
    symptom: row.symptom || row.symptoms || "",
    cancerType: row.cancer_type || "",
    imagingModality: row.imaging_modality || "wle",
    aiConfidence: row.ai_confidence ? Number(row.ai_confidence) : null,
    date: row.exam_date,
    imageSrc: row.image_src || "",
    verificationStatus: row.verification_status || "Draft",
    annotations: anns,
    address: row.address,
    createdAt: Number(row.created_at) || Date.now()
  };
};

const fromApiPatient = (p) => [
  p.id,
  p.name,
  p.age ?? null,
  p.gender ?? null,
  p.ageSex ?? (p.age && p.gender ? `${p.age}${p.gender.charAt(0)}` : null),
  p.contact ?? null,
  p.email ?? null,
  p.tobacco ?? null,
  p.riskCategory ?? null,
  p.symptoms ?? p.symptom ?? null,
  p.symptom ?? p.symptoms ?? null,
  p.cancerType ?? null,
  p.imagingModality ?? "wle",
  p.aiConfidence ? Number(p.aiConfidence) : null,
  p.date ?? null,
  p.imageSrc ?? null,
  p.verificationStatus ?? "Draft",
  JSON.stringify(p.annotations || []),
  p.address ?? null,
  p.createdAt ?? Date.now()
];

router.get("/", authRequired, async (req, res) => {
  try {
    try {
      const [rows] = await pool.query("SELECT * FROM patients ORDER BY created_at DESC");
      if (rows && rows.length > 0) {
        return res.json(rows.map(toApiPatient));
      }
    } catch (err) {
      console.warn("[patients] MySQL list query failed, using fallback:", err.message);
    }
    const fallbackList = getPatientsFallback();
    res.json(fallbackList.map(toApiPatient));
  } catch (err) {
    console.error("patients list error:", err.message);
    res.status(500).json({ message: "Failed to load patients" });
  }
});

router.get("/:id", authRequired, async (req, res) => {
  try {
    try {
      const [rows] = await pool.query("SELECT * FROM patients WHERE id = ?", [req.params.id]);
      if (rows && rows[0]) return res.json(toApiPatient(rows[0]));
    } catch (err) {
      console.warn("[patients] MySQL get query failed, using fallback:", err.message);
    }
    const fallbackList = getPatientsFallback();
    const found = fallbackList.find((p) => String(p.id) === String(req.params.id));
    if (found) return res.json(toApiPatient(found));
    res.status(404).json({ message: "Patient not found" });
  } catch (err) {
    console.error("patient get error:", err.message);
    res.status(500).json({ message: "Failed to load patient" });
  }
});

router.post("/", authRequired, async (req, res) => {
  try {
    const p = req.body;
    if (!p.id || !p.name) return res.status(400).json({ message: "id and name are required" });

    // Save to server fallback store immediately
    savePatientFallback(toApiPatient(p));

    // Persist to MySQL
    try {
      await pool.query(
        `INSERT INTO patients
          (id, name, age, gender, age_sex, contact, email, tobacco, risk_category, symptoms, symptom, cancer_type, imaging_modality, ai_confidence, exam_date, image_src, verification_status, annotations, address, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          name=VALUES(name), age=VALUES(age), gender=VALUES(gender), age_sex=VALUES(age_sex),
          contact=VALUES(contact), email=VALUES(email), tobacco=VALUES(tobacco),
          risk_category=VALUES(risk_category), symptoms=VALUES(symptoms), symptom=VALUES(symptom),
          cancer_type=VALUES(cancer_type), imaging_modality=VALUES(imaging_modality),
          ai_confidence=VALUES(ai_confidence), exam_date=VALUES(exam_date),
          image_src=VALUES(image_src), verification_status=VALUES(verification_status),
          annotations=VALUES(annotations), address=VALUES(address)`,
        fromApiPatient(p)
      );
      const [rows] = await pool.query("SELECT * FROM patients WHERE id = ?", [p.id]);
      if (rows && rows[0]) return res.status(201).json(toApiPatient(rows[0]));
    } catch (err) {
      console.warn("[patients] MySQL save error, saved to fallback JSON store:", err.message);
    }

    res.status(201).json(toApiPatient(p));
  } catch (err) {
    console.error("patient create error:", err.message);
    res.status(500).json({ message: "Failed to save patient" });
  }
});

router.put("/:id", authRequired, async (req, res) => {
  try {
    const p = { ...req.body, id: req.params.id };
    savePatientFallback(toApiPatient(p));

    try {
      await pool.query(
        `INSERT INTO patients
          (id, name, age, gender, age_sex, contact, email, tobacco, risk_category, symptoms, symptom, cancer_type, imaging_modality, ai_confidence, exam_date, image_src, verification_status, annotations, address, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          name=VALUES(name), age=VALUES(age), gender=VALUES(gender), age_sex=VALUES(age_sex),
          contact=VALUES(contact), email=VALUES(email), tobacco=VALUES(tobacco),
          risk_category=VALUES(risk_category), symptoms=VALUES(symptoms), symptom=VALUES(symptom),
          cancer_type=VALUES(cancer_type), imaging_modality=VALUES(imaging_modality),
          ai_confidence=VALUES(ai_confidence), exam_date=VALUES(exam_date),
          image_src=VALUES(image_src), verification_status=VALUES(verification_status),
          annotations=VALUES(annotations), address=VALUES(address)`,
        fromApiPatient(p)
      );
      const [rows] = await pool.query("SELECT * FROM patients WHERE id = ?", [p.id]);
      if (rows && rows[0]) return res.json(toApiPatient(rows[0]));
    } catch (err) {
      console.warn("[patients] MySQL update error, saved to fallback JSON store:", err.message);
    }

    res.json(toApiPatient(p));
  } catch (err) {
    console.error("patient update error:", err.message);
    res.status(500).json({ message: "Failed to update patient" });
  }
});

router.delete("/:id", authRequired, async (req, res) => {
  try {
    deletePatientFallback(req.params.id);
    try {
      await pool.query("DELETE FROM patients WHERE id = ?", [req.params.id]);
    } catch (err) {
      console.warn("[patients] MySQL delete warning:", err.message);
    }
    res.json({ success: true });
  } catch (err) {
    console.error("patient delete error:", err.message);
    res.status(500).json({ message: "Failed to delete patient" });
  }
});

router.post("/import", authRequired, async (req, res) => {
  const patients = req.body;
  if (!Array.isArray(patients)) return res.status(400).json({ message: "Expected an array of patients" });

  // Whole batch commits or none of it does — a mid-batch failure previously
  // left partially-imported data with no way to tell which rows landed.
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let imported = 0;
    let skipped = 0;
    for (const p of patients) {
      if (!p.id || !p.name) {
        skipped++;
        continue;
      }
      await conn.query(
        `INSERT INTO patients
          (id, name, age, gender, age_sex, contact, email, tobacco, risk_category, symptoms, exam_date, image_src, verification_status, annotations, address, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          name=VALUES(name), age=VALUES(age), gender=VALUES(gender), age_sex=VALUES(age_sex),
          contact=VALUES(contact), email=VALUES(email), tobacco=VALUES(tobacco),
          risk_category=VALUES(risk_category), symptoms=VALUES(symptoms), exam_date=VALUES(exam_date),
          image_src=VALUES(image_src), verification_status=VALUES(verification_status),
          annotations=VALUES(annotations), address=VALUES(address)`,
        fromApiPatient(p)
      );
      imported++;
    }
    await conn.commit();
    const [rows] = await conn.query("SELECT * FROM patients ORDER BY created_at DESC");
    res.json({ count: imported, skipped, patients: rows.map(toApiPatient) });
  } catch (err) {
    await conn.rollback();
    console.error("patients import error:", err.message);
    res.status(500).json({ message: "Bulk import failed — no changes were saved" });
  } finally {
    conn.release();
  }
});

module.exports = router;
