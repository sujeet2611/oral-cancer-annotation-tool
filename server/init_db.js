const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

async function init() {
  console.log("Connecting to MySQL...");
  let rootConn;
  try {
    rootConn = await mysql.createConnection({
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT) || 3306,
      user: "root",
      password: ""
    });
  } catch (e) {
    console.error("Could not connect as root, attempting with .env credentials...", e.message);
    rootConn = await mysql.createConnection({
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD
    });
  }

  console.log("Connected to MySQL server.");

  // Create user icmr_app if root
  try {
    await rootConn.query(`CREATE USER IF NOT EXISTS 'icmr_app'@'localhost' IDENTIFIED BY 'IcmrApp#2026Dev!'`);
    await rootConn.query(`CREATE USER IF NOT EXISTS 'icmr_app'@'127.0.0.1' IDENTIFIED BY 'IcmrApp#2026Dev!'`);
    await rootConn.query(`CREATE USER IF NOT EXISTS 'icmr_app'@'%' IDENTIFIED BY 'IcmrApp#2026Dev!'`);
    await rootConn.query(`GRANT ALL PRIVILEGES ON icmr_oral_cancer.* TO 'icmr_app'@'localhost'`);
    await rootConn.query(`GRANT ALL PRIVILEGES ON icmr_oral_cancer.* TO 'icmr_app'@'127.0.0.1'`);
    await rootConn.query(`GRANT ALL PRIVILEGES ON icmr_oral_cancer.* TO 'icmr_app'@'%'`);
    await rootConn.query(`FLUSH PRIVILEGES`);
    console.log("User 'icmr_app' configured with full permissions.");
  } catch (e) {
    console.warn("User creation warning:", e.message);
  }

  // Ensure DB exists
  await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || "icmr_oral_cancer"}\``);
  await rootConn.changeUser({ database: process.env.DB_NAME || "icmr_oral_cancer" });

  // Drop old tables to ensure schema matches schema.sql cleanly
  const [tables] = await rootConn.query("SHOW TABLES");
  await rootConn.query("SET FOREIGN_KEY_CHECKS = 0");
  for (const r of tables) {
    const t = Object.values(r)[0];
    await rootConn.query(`DROP TABLE IF EXISTS \`${t}\``);
  }
  await rootConn.query("SET FOREIGN_KEY_CHECKS = 1");
  console.log("Old tables cleaned.");

  // Run schema.sql
  const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
  const statements = schemaSql.split(";").map((s) => s.trim()).filter((s) => s.length > 0);
  for (const stmt of statements) {
    await rootConn.query(stmt);
  }
  console.log("Schema tables created successfully.");

  // Seed demo users
  const demoUsers = [
    { name: "Dr. A. Sharma", email: "doctor@icmr.gov.in", role: "doctor", phone: "9876543210", pass: "Doctor@123" },
    { name: "Admin Officer", email: "admin@icmr.gov.in", role: "admin", phone: "9876543211", pass: "Admin@123" },
    { name: "R. Verma (Lab Tech)", email: "lab@icmr.gov.in", role: "lab", phone: "9876543212", pass: "Lab@123" },
    { name: "P. Singh (Reception)", email: "reception@icmr.gov.in", role: "reception", phone: "9876543213", pass: "Reception@123" }
  ];

  for (const u of demoUsers) {
    const hash = await bcrypt.hash(u.pass, 10);
    await rootConn.query(
      "INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)",
      [u.name, u.email, hash, u.role, u.phone]
    );
  }
  console.log("Default demo accounts created:");
  demoUsers.forEach(u => console.log(`  - ${u.email} (${u.role}) -> Password: ${u.pass}`));

  await rootConn.end();
}

init().catch((err) => {
  console.error("Init DB failed:", err);
  process.exit(1);
});
