const fs = require("fs");
const path = require("path");
const pool = require("./db");

const dataDir = path.join(__dirname, "..", "src", "data");
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf-8"));

async function seed() {
  const patients = readJson("patient_registration.json");
  for (const p of patients) {
    const ageSex = p.gender ? `${p.age}${p.gender[0].toUpperCase()}` : null;
    await pool.query(
      `INSERT IGNORE INTO patients (id, name, age, gender, age_sex, contact, address, exam_date, verification_status, annotations, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Verified', JSON_ARRAY(), ?)`,
      [p.id, p.name, p.age, p.gender, ageSex, p.phone, p.address, p.createdAt, Date.parse(p.createdAt) || Date.now()]
    );
  }
  console.log(`Seeded ${patients.length} patients`);

  const consultations = readJson("doctor_consultation.json");
  for (const c of consultations) {
    await pool.query(
      `INSERT IGNORE INTO doctor_consultations (id, patient_id, doctor_name, consult_date, notes, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'Completed', ?)`,
      [c.consultId, c.patientId, c.doctor, c.date, c.notes, Date.parse(c.date) || Date.now()]
    );
  }
  console.log(`Seeded ${consultations.length} doctor consultations`);

  const reports = readJson("reports.json");
  for (const r of reports) {
    await pool.query(
      `INSERT IGNORE INTO reports (id, patient_id, type, author, summary, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [r.reportId, r.patientId, r.type, r.author, r.summary, Date.parse(r.createdAt) || Date.now()]
    );
  }
  console.log(`Seeded ${reports.length} reports`);

  const prescriptions = readJson("prescription.json");
  for (const p of prescriptions) {
    await pool.query(
      `INSERT IGNORE INTO prescriptions (id, patient_id, doctor_name, prescription_date, medications, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [p.prescriptionId, p.patientId, p.doctor, p.date, p.medications, p.notes, Date.parse(p.date) || Date.now()]
    );
  }
  console.log(`Seeded ${prescriptions.length} prescriptions`);

  await pool.end();
  console.log("Seed complete.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
