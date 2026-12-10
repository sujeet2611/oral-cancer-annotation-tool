const express = require("express");
const cors = require("cors");
require("dotenv").config({ path: require("path").join(__dirname, ".env") });

const authRoutes = require("./routes/auth");
const patientsRoutes = require("./routes/patients");
const consultationsRoutes = require("./routes/consultations");
const reportsRoutes = require("./routes/reports");
const prescriptionsRoutes = require("./routes/prescriptions");
const labTestsRoutes = require("./routes/labTests");
const datasetImagesRoutes = require("./routes/datasetImages");
const contactRoutes = require("./routes/contact");
const dashboardRoutes = require("./routes/dashboard");

// Fail fast rather than booting with an undefined signing key — a missing
// JWT_SECRET would otherwise make every issued token trivially forgeable.
if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET is not set. Create server/.env before starting the API.");
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "25mb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/patients", patientsRoutes);
app.use("/api/consultations", consultationsRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/prescriptions", prescriptionsRoutes);
app.use("/api/lab-tests", labTestsRoutes);
app.use("/api/dataset-images", datasetImagesRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/dashboard", dashboardRoutes);

const HOST = process.env.HOST || "0.0.0.0";
const PORT = process.env.PORT || 5001;
app.listen(PORT, HOST, () => {
  console.log(`ICMR backend API listening on http://${HOST}:${PORT} and http://localhost:${PORT}`);
});
