const express = require("express");
const nodemailer = require("nodemailer");

const router = express.Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const NAME_RE  = /^[a-zA-Z\s.''-]+$/;

function validateBody({ firstName, lastName, mobile, email, message }) {
  const errors = {};
  const fName  = (firstName || "").trim();
  const lName  = (lastName  || "").trim();
  const mob    = (mobile    || "").replace(/\D/g, "");
  const mail   = (email     || "").trim();

  if (!fName)                         errors.firstName = "First name is required.";
  else if (fName.length < 2)          errors.firstName = "First name must be at least 2 characters.";
  else if (!NAME_RE.test(fName))      errors.firstName = "First name should contain letters and spaces only.";

  if (!lName)                         errors.lastName = "Last name is required.";
  else if (!NAME_RE.test(lName))      errors.lastName = "Last name should contain letters and spaces only.";

  if (!mob)                           errors.mobile = "Mobile number is required.";
  else if (mob.length !== 10)         errors.mobile = `Mobile number must be 10 digits (got ${mob.length}).`;
  else if (!/^[6-9]\d{9}$/.test(mob)) errors.mobile = "Mobile must start with 6, 7, 8, or 9.";

  if (!mail)                          errors.email = "Email is required.";
  else if (!EMAIL_RE.test(mail))      errors.email = "Please enter a valid email address.";

  if (message && message.length > 500) errors.message = "Message cannot exceed 500 characters.";

  return errors;
}

// ─── Lazy-create transporter (re-used across requests) ───────────────────────

let _transporter = null;

function getTransporter() {
  if (_transporter) return _transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null; // SMTP not configured yet
  }

  _transporter = nodemailer.createTransport({
    host:   SMTP_HOST,
    port:   Number(SMTP_PORT) || 587,
    secure: SMTP_SECURE === "true", // true → port 465, false → STARTTLS
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  return _transporter;
}

// ─── POST /api/contact ────────────────────────────────────────────────────────

router.post("/", async (req, res) => {
  try {
    const { firstName, lastName, mobile, email, message } = req.body || {};

    // Server-side validation (mirrors the frontend)
    const errors = validateBody({ firstName, lastName, mobile, email, message });
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Validation failed", errors });
    }

    const fName = firstName.trim();
    const lName = lastName.trim();
    const mob   = mobile.replace(/\D/g, "");
    const mail  = email.trim();
    const msg   = (message || "").trim() || "(no message provided)";
    const fullName = `${fName} ${lName}`;
    const now   = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    const toAddress   = process.env.CONTACT_TO   || "msanjay@cdac.in";
    const fromAddress = process.env.CONTACT_FROM  || `"ICMR Oral Cancer Portal" <${process.env.SMTP_USER}>`;

    // ── Plain-text body ──
    const textBody = [
      "New Contact Inquiry — ICMR Oral Cancer Screening Portal",
      "─────────────────────────────────────────────────────",
      `Name    : ${fullName}`,
      `Mobile  : ${mob}`,
      `Email   : ${mail}`,
      `Time    : ${now}`,
      "",
      "Message:",
      msg,
      "",
      "─────────────────────────────────────────────────────",
      "This email was sent automatically from the ICMR landing page contact form.",
    ].join("\n");

    // ── HTML body ──
    const htmlBody = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #ddd;border-radius:8px;overflow:hidden;">
        <div style="background:#1a4fa0;padding:20px 24px;">
          <h2 style="color:#fff;margin:0;font-size:18px;">New Contact Inquiry</h2>
          <p style="color:#c9d9f5;margin:4px 0 0;font-size:13px;">ICMR Oral Cancer Screening Portal</p>
        </div>
        <div style="padding:24px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:8px 0;color:#555;width:110px;"><strong>Name</strong></td><td style="padding:8px 0;">${fullName}</td></tr>
            <tr><td style="padding:8px 0;color:#555;"><strong>Mobile</strong></td><td style="padding:8px 0;">${mob}</td></tr>
            <tr><td style="padding:8px 0;color:#555;"><strong>Email</strong></td><td style="padding:8px 0;"><a href="mailto:${mail}">${mail}</a></td></tr>
            <tr><td style="padding:8px 0;color:#555;"><strong>Submitted</strong></td><td style="padding:8px 0;">${now}</td></tr>
          </table>
          <hr style="border:none;border-top:1px solid #eee;margin:16px 0;" />
          <p style="font-size:14px;color:#333;margin:0 0 6px;"><strong>Message:</strong></p>
          <p style="font-size:14px;color:#444;background:#f8f9fa;padding:12px;border-radius:6px;white-space:pre-wrap;">${msg}</p>
        </div>
        <div style="background:#f0f4fb;padding:12px 24px;font-size:12px;color:#888;text-align:center;">
          Sent automatically from the ICMR landing-page contact form.
        </div>
      </div>`;

    const transporter = getTransporter();

    if (!transporter) {
      // SMTP not configured — log the enquiry and still return success to the user
      console.warn("[contact] SMTP not configured. Enquiry details:");
      console.warn(`  Name: ${fullName} | Mobile: ${mob} | Email: ${mail}`);
      console.warn(`  Message: ${msg}`);
      return res.status(200).json({
        message: "Inquiry received. (Email delivery not yet configured on this server.)",
      });
    }

    await transporter.sendMail({
      from:    fromAddress,
      to:      toAddress,
      replyTo: mail,
      subject: `[ICMR] Contact Inquiry from ${fullName}`,
      text:    textBody,
      html:    htmlBody,
    });

    console.log(`[contact] Inquiry from ${fullName} <${mail}> forwarded to ${toAddress}`);
    return res.status(200).json({ message: "Inquiry sent successfully." });
  } catch (err) {
    console.error("[contact] Failed to send inquiry email:", err.message);
    return res.status(500).json({ message: "Failed to send inquiry. Please try again later." });
  }
});

module.exports = router;
