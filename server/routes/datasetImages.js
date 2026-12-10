const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");
const AdmZip = require("adm-zip");
const pool = require("../db");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

const TRAINING_DATA_DIR = path.join(__dirname, "..", "..", "backend", "training_data");
const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png"]);

fs.mkdirSync(TRAINING_DATA_DIR, { recursive: true });

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 16 * 1024 * 1024 } });

const toApi = (row) => ({
  id: row.id,
  filePath: row.file_path,
  originalName: row.original_name,
  patientId: row.patient_id,
  label: row.label,
  source: row.source,
  batchId: row.batch_id,
  uploadedAt: row.uploaded_at
});

// Match a filename/foldername against known patient IDs (exact token or substring)
const matchPatientId = (text, patientIds) => {
  if (!text) return null;
  const upperText = text.toUpperCase();
  for (const id of patientIds) {
    if (upperText.includes(id.toUpperCase())) return id;
  }
  return null;
};

const loadPatientIds = async () => {
  const [rows] = await pool.query("SELECT id FROM patients");
  return rows.map((r) => r.id);
};

const insertImage = async ({ filePath, originalName, patientId, source, batchId, uploadedBy }) => {
  const [result] = await pool.query(
    `INSERT INTO dataset_images (file_path, original_name, patient_id, source, batch_id, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [filePath, originalName, patientId, source, batchId, uploadedBy || null]
  );
  return result.insertId;
};

// ─────────────────────────────────────────────────────────────────
// OPTION A: raw image files, uncompressed
// ─────────────────────────────────────────────────────────────────
router.post("/upload", authRequired, upload.array("images", 200), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "No images uploaded" });
    }

    const patientIds = await loadPatientIds();
    const batchId = "BATCH-" + Date.now().toString(36).toUpperCase();
    const batchDir = path.join(TRAINING_DATA_DIR, batchId);
    fs.mkdirSync(batchDir, { recursive: true });

    let saved = 0;
    let linked = 0;
    const results = [];

    for (const file of req.files) {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!IMAGE_EXT.has(ext)) continue;

      const safeName = crypto.randomBytes(6).toString("hex") + ext;
      const destPath = path.join(batchDir, safeName);
      fs.writeFileSync(destPath, file.buffer);

      const relativePath = path.relative(path.join(__dirname, "..", ".."), destPath).replace(/\\/g, "/");
      const patientId = matchPatientId(file.originalname, patientIds);
      if (patientId) linked++;

      const id = await insertImage({
        filePath: relativePath,
        originalName: file.originalname,
        patientId,
        source: "manual_upload",
        batchId,
        uploadedBy: req.body.uploadedBy
      });
      results.push({ id, originalName: file.originalname, patientId });
      saved++;
    }

    res.status(201).json({ batchId, saved, linkedToPatient: linked, unlinked: saved - linked, images: results });
  } catch (err) {
    console.error("dataset image upload error:", err.message);
    res.status(500).json({ message: "Failed to save images" });
  }
});

// ─────────────────────────────────────────────────────────────────
// OPTION B: ZIP archive, extracted server-side
// ─────────────────────────────────────────────────────────────────
router.post("/upload-zip", authRequired, upload.single("zip"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No ZIP file uploaded" });
    }

    const patientIds = await loadPatientIds();
    const batchId = "BATCH-" + Date.now().toString(36).toUpperCase();
    const batchDir = path.join(TRAINING_DATA_DIR, batchId);
    fs.mkdirSync(batchDir, { recursive: true });

    const zip = new AdmZip(req.file.buffer);
    const entries = zip.getEntries().filter((e) => !e.isDirectory && IMAGE_EXT.has(path.extname(e.entryName).toLowerCase()));

    if (entries.length === 0) {
      return res.status(400).json({ message: "ZIP contains no supported image files (jpg/png)" });
    }

    let saved = 0;
    let linked = 0;
    const results = [];

    for (const entry of entries) {
      const ext = path.extname(entry.entryName).toLowerCase();
      const safeName = crypto.randomBytes(6).toString("hex") + ext;
      const destPath = path.join(batchDir, safeName);
      fs.writeFileSync(destPath, entry.getData());

      const relativePath = path.relative(path.join(__dirname, "..", ".."), destPath).replace(/\\/g, "/");
      // Try matching patient ID from the full entry path first (handles zip/<patientId>/img.jpg),
      // fall back to just the filename
      const patientId = matchPatientId(entry.entryName, patientIds);
      if (patientId) linked++;

      const id = await insertImage({
        filePath: relativePath,
        originalName: entry.entryName,
        patientId,
        source: "zip_batch",
        batchId,
        uploadedBy: req.body.uploadedBy
      });
      results.push({ id, originalName: entry.entryName, patientId });
      saved++;
    }

    res.status(201).json({ batchId, saved, linkedToPatient: linked, unlinked: saved - linked, images: results });
  } catch (err) {
    console.error("dataset zip upload error:", err.message);
    res.status(500).json({ message: "Failed to extract and save ZIP archive" });
  }
});

// ─────────────────────────────────────────────────────────────────
// LIST — for verification / future dataset browser
// ─────────────────────────────────────────────────────────────────
router.get("/", authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM dataset_images ORDER BY uploaded_at DESC LIMIT 500");
    res.json(rows.map(toApi));
  } catch (err) {
    console.error("dataset images list error:", err.message);
    res.status(500).json({ message: "Failed to load dataset images" });
  }
});

module.exports = router;
