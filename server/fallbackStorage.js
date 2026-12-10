const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "data");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch (e) {
      console.warn("[fallbackStorage] Could not create data directory:", e.message);
    }
  }
}

function readJson(filename, defaultVal = []) {
  ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.warn(`[fallbackStorage] Failed reading ${filename}:`, err.message);
  }
  return defaultVal;
}

function writeJson(filename, data) {
  ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.warn(`[fallbackStorage] Failed writing ${filename}:`, err.message);
    return false;
  }
}

// ── USERS FALLBACK ──
const USERS_FILE = "users_fallback.json";

function getUsersFallback() {
  return readJson(USERS_FILE, []);
}

function saveUserFallback(user) {
  const users = getUsersFallback();
  const cleanEmail = (user.email || "").toLowerCase().trim();
  const idx = users.findIndex((u) => (u.email || "").toLowerCase().trim() === cleanEmail);
  if (idx >= 0) {
    users[idx] = { ...users[idx], ...user };
  } else {
    users.push(user);
  }
  writeJson(USERS_FILE, users);
  return user;
}

function findUserFallbackByEmail(email) {
  const users = getUsersFallback();
  const cleanEmail = (email || "").toLowerCase().trim();
  return users.find((u) => (u.email || "").toLowerCase().trim() === cleanEmail);
}

// ── PATIENTS FALLBACK ──
const PATIENTS_FILE = "patients_fallback.json";

function getPatientsFallback() {
  return readJson(PATIENTS_FILE, []);
}

function savePatientFallback(patient) {
  const patients = getPatientsFallback();
  const idx = patients.findIndex((p) => String(p.id) === String(patient.id));
  if (idx >= 0) {
    patients[idx] = { ...patients[idx], ...patient };
  } else {
    patients.unshift(patient);
  }
  writeJson(PATIENTS_FILE, patients);
  return patient;
}

function deletePatientFallback(id) {
  const patients = getPatientsFallback();
  const filtered = patients.filter((p) => String(p.id) !== String(id));
  writeJson(PATIENTS_FILE, filtered);
  return true;
}

// ── REPORTS FALLBACK ──
const REPORTS_FILE = "reports_fallback.json";

function getReportsFallback() {
  return readJson(REPORTS_FILE, []);
}

function saveReportFallback(report) {
  const reports = getReportsFallback();
  const idx = reports.findIndex((r) => String(r.id) === String(report.id));
  if (idx >= 0) {
    reports[idx] = { ...reports[idx], ...report };
  } else {
    reports.unshift(report);
  }
  writeJson(REPORTS_FILE, reports);
  return report;
}

function deleteReportFallback(id) {
  const reports = getReportsFallback();
  const filtered = reports.filter((r) => String(r.id) !== String(id));
  writeJson(REPORTS_FILE, filtered);
  return true;
}

module.exports = {
  getUsersFallback,
  saveUserFallback,
  findUserFallbackByEmail,
  getPatientsFallback,
  savePatientFallback,
  deletePatientFallback,
  getReportsFallback,
  saveReportFallback,
  deleteReportFallback
};
