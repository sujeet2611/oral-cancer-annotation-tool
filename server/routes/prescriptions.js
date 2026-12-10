const express = require("express");
const pool = require("../db");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

const toApi = (row) => ({
  id: row.id,
  patientId: row.patient_id,
  doctor: row.doctor_name,
  date: row.prescription_date,
  medications: row.medications,
  notes: row.notes,
  createdAt: Number(row.created_at)
});

router.get("/", authRequired, async (req, res) => {
  try {
    const { patientId } = req.query;
    const [rows] = patientId
      ? await pool.query("SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY created_at DESC", [patientId])
      : await pool.query("SELECT * FROM prescriptions ORDER BY created_at DESC");
    res.json(rows.map(toApi));
  } catch (err) {
    console.error("prescriptions list error:", err.message);
    res.status(500).json({ message: "Failed to load prescriptions" });
  }
});

router.post("/", authRequired, async (req, res) => {
  try {
    const p = req.body;
    if (!p.id || !p.patientId) return res.status(400).json({ message: "id and patientId are required" });
    await pool.query(
      `INSERT INTO prescriptions (id, patient_id, doctor_name, prescription_date, medications, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE doctor_name=VALUES(doctor_name), prescription_date=VALUES(prescription_date),
        medications=VALUES(medications), notes=VALUES(notes)`,
      [p.id, p.patientId, p.doctor || null, p.date || null, p.medications || null, p.notes || null, p.createdAt || Date.now()]
    );
    const [rows] = await pool.query("SELECT * FROM prescriptions WHERE id = ?", [p.id]);
    res.status(201).json(toApi(rows[0]));
  } catch (err) {
    console.error("prescription create error:", err.message);
    res.status(500).json({ message: "Failed to save prescription" });
  }
});

router.delete("/:id", authRequired, async (req, res) => {
  try {
    await pool.query("DELETE FROM prescriptions WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error("prescription delete error:", err.message);
    res.status(500).json({ message: "Failed to delete prescription" });
  }
});

module.exports = router;
