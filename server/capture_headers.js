const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUTPUT_DIR = path.join(__dirname, "..", "screenshots");
const ARTIFACT_DIR = "C:\\Users\\hp\\.gemini\\antigravity\\brain\\ba47e727-7ab4-47a5-b667-839aeff99977";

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
      } catch (e) {}
    };
    ws.addEventListener("message", handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Launching headless Chrome for header screenshot capture...");
  const chrome = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      "--disable-gpu",
      "--remote-debugging-port=9223",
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
    const targetsRes = await fetch("http://127.0.0.1:9223/json/list");
    const targets = await targetsRes.json();
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);

    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    await sendCommand(ws, "Page.enable");
    await sendCommand(ws, "Runtime.enable");

    const injectAuthScript = `
      try {
        localStorage.setItem("icmr_user", JSON.stringify({
          id: 1,
          name: "Dr. A. Sharma",
          email: "doctor@icmr.gov.in",
          role: "doctor",
          phone: "+91 98765 43210"
        }));
        localStorage.setItem("icmr_auth_token", ${JSON.stringify(token)});
        localStorage.setItem("icmr_selected_patient_id", "PAT-GMCH-RGB-002");
      } catch(e) {}
    `;

    await sendCommand(ws, "Page.addScriptToEvaluateOnNewDocument", {
      source: injectAuthScript
    });

    const pages = [
      {
        url: "http://localhost:3000/data-annotation?patientId=PAT-GMCH-RGB-002",
        name: "fixed_header_data_annotation.png",
        waitMs: 3500
      },
      {
        url: "http://localhost:3000/oral-screening",
        name: "fixed_header_oral_screening.png",
        waitMs: 3500
      }
    ];

    for (const p of pages) {
      console.log("Navigating to " + p.url + "...");
      await sendCommand(ws, "Page.navigate", { url: p.url });
      await sleep(p.waitMs);

      // If on oral-screening, let's switch to step 2 to see the header bar!
      if (p.url.includes("oral-screening")) {
        try {
          await sendCommand(ws, "Runtime.evaluate", {
            expression: `
              const tabs = document.querySelectorAll(".tab");
              if (tabs && tabs[1]) {
                tabs[1].disabled = false;
                tabs[1].click();
              }
            `
          });
          await sleep(1500);
        } catch (_) {}
      }

      console.log("Capturing " + p.name + "...");
      const { data } = await sendCommand(ws, "Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: false
      });

      const buffer = Buffer.from(data, "base64");
      const localPath = path.join(OUTPUT_DIR, p.name);
      fs.writeFileSync(localPath, buffer);
      const artPath = path.join(ARTIFACT_DIR, p.name);
      fs.writeFileSync(artPath, buffer);
      console.log("Saved: " + localPath + " (" + (buffer.length / 1024).toFixed(1) + " KB)");
    }

    ws.close();
    console.log("Done!");
  } finally {
    try {
      chrome.kill();
    } catch (_) {}
  }
}

main().catch(console.error);
