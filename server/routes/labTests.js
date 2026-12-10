const express = require("express");
const pool = require("../db");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

const toApi = (row) => ({
  id: row.id,
  patientId: row.patient_id,
  testType: row.test_type,
  status: row.status,
  requestedBy: row.requested_by,
  requestedDate: row.requested_date,
  result: row.result,
  resultDate: row.result_date,
  createdAt: Number(row.created_at)
});

router.get("/", authRequired, async (req, res) => {
  try {
    const { patientId } = req.query;
    const [rows] = patientId
      ? await pool.query("SELECT * FROM lab_tests WHERE patient_id = ? ORDER BY created_at DESC", [patientId])
      : await pool.query("SELECT * FROM lab_tests ORDER BY created_at DESC");
    res.json(rows.map(toApi));
  } catch (err) {
    console.error("lab tests list error:", err.message);
    res.status(500).json({ message: "Failed to load lab tests" });
  }
});

router.post("/", authRequired, async (req, res) => {
  try {
    const l = req.body;
    if (!l.id || !l.patientId) return res.status(400).json({ message: "id and patientId are required" });
    await pool.query(
      `INSERT INTO lab_tests (id, patient_id, test_type, status, requested_by, requested_date, result, result_date, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE test_type=VALUES(test_type), status=VALUES(status), requested_by=VALUES(requested_by),
        requested_date=VALUES(requested_date), result=VALUES(result), result_date=VALUES(result_date)`,
      [
        l.id,
        l.patientId,
        l.testType || null,
        l.status || "Pending",
        l.requestedBy || null,
        l.requestedDate || null,
        l.result || null,
        l.resultDate || null,
        l.createdAt || Date.now()
      ]
    );
    const [rows] = await pool.query("SELECT * FROM lab_tests WHERE id = ?", [l.id]);
    res.status(201).json(toApi(rows[0]));
  } catch (err) {
    console.error("lab test create error:", err.message);
    res.status(500).json({ message: "Failed to save lab test" });
  }
});

router.delete("/:id", authRequired, async (req, res) => {
  try {
    await pool.query("DELETE FROM lab_tests WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error("lab test delete error:", err.message);
    res.status(500).json({ message: "Failed to delete lab test" });
  }
});

module.exports = router;
