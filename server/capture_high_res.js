const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUTPUT_DIR = path.join(__dirname, "..", "screenshots");
const ARTIFACT_DIR = "C:\\Users\\hp\\.gemini\\antigravity\\brain\\ba47e727-7ab4-47a5-b667-839aeff99977";

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const token = jwt.sign(
  { id: 1, email: "doctor@icmr.gov.in", name: "Dr. A. Sharma", role: "doctor" },
  process.env.JWT_SECRET || "icmr_oral_cancer_jwt_dev_secret_2026_change_in_prod",
  { expiresIn: "7d" }
);

function sendCommand(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 1000000);
    const handler = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          ws.removeEventListener("message", handler);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      } catch (e) {
        // ignore other messages
      }
    };
    ws.addEventListener("message", handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Launching headless Chrome for 4K screenshot capture...");
  const chrome = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      "--disable-gpu",
      "--remote-debugging-port=9222",
      "--window-size=1920,1080",
      "--force-device-scale-factor=2",
      "--no-first-run",
      "--no-default-browser-check",
      "about:blank"
    ],
    { stdio: "ignore" }
  );

  await sleep(1500);

  try {
    const targetsRes = await fetch("http://127.0.0.1:9222/json/list");
    const targets = await targetsRes.json();
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    if (!pageTarget || !pageTarget.webSocketDebuggerUrl) {
      throw new Error("Could not find WebSocket debugger URL on port 9222");
    }

    console.log("Connecting via CDP WebSocket:", pageTarget.webSocketDebuggerUrl);
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);

    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    await sendCommand(ws, "Page.enable");
    await sendCommand(ws, "Runtime.enable");

    // Pre-inject Auth credentials so that protected routes load seamlessly
    const injectAuthScript = `
      try {
        localStorage.setItem("icmr_user", JSON.stringify({
          id: 1,
          name: "Dr. A. Sharma",
          email: "doctor@icmr.gov.in",
          role: "doctor",
          phone: "+91 98765 43210",
          bio: "Senior Oncologist, GMCH Chandigarh"
        }));
        localStorage.setItem("icmr_auth_token", ${JSON.stringify(token)});
        localStorage.setItem("icmr_selected_patient_id", "PAT-GMCH-RGB-001");
      } catch(e) {}
    `;

    await sendCommand(ws, "Page.addScriptToEvaluateOnNewDocument", {
      source: injectAuthScript
    });

    const pagesToCapture = [
      {
        url: "http://localhost:3000/",
        name: "01_icmr_home_portal_4k.png",
        waitMs: 3000,
        desc: "Landing Page & National Initiative Overview"
      },
      {
        url: "http://localhost:3000/dashboard",
        name: "02_icmr_clinical_dashboard_4k.png",
        waitMs: 3500,
        desc: "Clinical Analytics & Screening Volume Dashboard"
      },
      {
        url: "http://localhost:3000/patients",
        name: "03_icmr_patients_registry_4k.png",
        waitMs: 3000,
        desc: "Patient Directory & Multi-Center Registry"
      },
      {
        url: "http://localhost:3000/data-annotation?patientId=PAT-GMCH-RGB-001",
        name: "04_icmr_annotation_studio_4k.png",
        waitMs: 4000,
        desc: "DeepNet v2.4 + MedSAM AI Annotation Studio"
      },
      {
        url: "http://localhost:3000/oral-screening",
        name: "05_icmr_oral_screening_triage_4k.png",
        waitMs: 3500,
        desc: "Three-Step Clinical Oral Cancer Screening Triage"
      }
    ];

    for (const p of pagesToCapture) {
      console.log(`Navigating to ${p.url} (${p.desc})...`);
      await sendCommand(ws, "Page.navigate", { url: p.url });
      await sleep(p.waitMs);

      console.log(`Capturing 4K screenshot for ${p.name}...`);
      const { data } = await sendCommand(ws, "Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: false
      });

      const buffer = Buffer.from(data, "base64");
      const localPath = path.join(OUTPUT_DIR, p.name);
      fs.writeFileSync(localPath, buffer);

      // Also copy to artifact dir so user can preview directly
      const artifactPath = path.join(ARTIFACT_DIR, p.name);
      fs.writeFileSync(artifactPath, buffer);

      console.log(` Saved: ${localPath} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
    }

    ws.close();
    console.log("All high-resolution 4K images generated successfully!");
  } finally {
    try {
      chrome.kill();
    } catch (_) {}
  }
}

main().catch((err) => {
  console.error("Capture failed:", err);
  process.exit(1);
});
