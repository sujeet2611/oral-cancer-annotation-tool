const express = require("express");
const pool = require("../db");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

const toApi = (row) => ({
  id: row.id,
  patientId: row.patient_id,
  doctor: row.doctor_name,
  date: row.consult_date,
  chiefComplaint: row.chief_complaint,
  diagnosis: row.diagnosis,
  notes: row.notes,
  prescription: row.prescription,
  followUpDate: row.follow_up_date,
  status: row.status,
  createdAt: Number(row.created_at)
});

router.get("/", authRequired, async (req, res) => {
  try {
    const { patientId } = req.query;
    const [rows] = patientId
      ? await pool.query("SELECT * FROM doctor_consultations WHERE patient_id = ? ORDER BY created_at DESC", [patientId])
      : await pool.query("SELECT * FROM doctor_consultations ORDER BY created_at DESC");
    res.json(rows.map(toApi));
  } catch (err) {
    console.error("consultations list error:", err.message);
    res.status(500).json({ message: "Failed to load consultations" });
  }
});

router.get("/:id", authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM doctor_consultations WHERE id = ?", [req.params.id]);
    if (!rows[0]) return res.status(404).json({ message: "Consultation not found" });
    res.json(toApi(rows[0]));
  } catch (err) {
    console.error("consultation get error:", err.message);
    res.status(500).json({ message: "Failed to load consultation" });
  }
});

router.post("/", authRequired, async (req, res) => {
  try {
    const c = req.body;
    if (!c.id || !c.patientId || !c.doctor) {
      return res.status(400).json({ message: "id, patientId and doctor are required" });
    }
    await pool.query(
      `INSERT INTO doctor_consultations
        (id, patient_id, doctor_name, consult_date, chief_complaint, diagnosis, notes, prescription, follow_up_date, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        doctor_name=VALUES(doctor_name), consult_date=VALUES(consult_date), chief_complaint=VALUES(chief_complaint),
        diagnosis=VALUES(diagnosis), notes=VALUES(notes), prescription=VALUES(prescription),
        follow_up_date=VALUES(follow_up_date), status=VALUES(status)`,
      [
        c.id,
        c.patientId,
        c.doctor,
        c.date,
        c.chiefComplaint || null,
        c.diagnosis || null,
        c.notes || null,
        c.prescription || null,
        c.followUpDate || null,
        c.status || "Completed",
        c.createdAt || Date.now()
      ]
    );
    const [rows] = await pool.query("SELECT * FROM doctor_consultations WHERE id = ?", [c.id]);
    res.status(201).json(toApi(rows[0]));
  } catch (err) {
    console.error("consultation create error:", err.message);
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ message: "Patient not found for this consultation" });
    }
    res.status(500).json({ message: "Failed to save consultation" });
  }
});

router.put("/:id", authRequired, async (req, res) => {
  try {
    const c = req.body;
    await pool.query(
      `UPDATE doctor_consultations SET
        doctor_name=?, consult_date=?, chief_complaint=?, diagnosis=?, notes=?, prescription=?, follow_up_date=?, status=?
       WHERE id=?`,
      [
        c.doctor,
        c.date,
        c.chiefComplaint || null,
        c.diagnosis || null,
        c.notes || null,
        c.prescription || null,
        c.followUpDate || null,
        c.status || "Completed",
        req.params.id
      ]
    );
    const [rows] = await pool.query("SELECT * FROM doctor_consultations WHERE id = ?", [req.params.id]);
    if (!rows[0]) return res.status(404).json({ message: "Consultation not found" });
    res.json(toApi(rows[0]));
  } catch (err) {
    console.error("consultation update error:", err.message);
    res.status(500).json({ message: "Failed to update consultation" });
  }
});

router.delete("/:id", authRequired, async (req, res) => {
  try {
    await pool.query("DELETE FROM doctor_consultations WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error("consultation delete error:", err.message);
    res.status(500).json({ message: "Failed to delete consultation" });
  }
});

module.exports = router;
