const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");
const { authRequired } = require("../middleware/auth");
const {
  getUsersFallback,
  saveUserFallback,
  findUserFallbackByEmail
} = require("../fallbackStorage");

const router = express.Router();

const MIN_PASSWORD_LENGTH = 6;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ─── DEMO / OFFLINE ACCOUNTS ──────────────────────────────────────────────────
// Must be declared before the /login route uses it.
const DEMO_ACCOUNTS = [
  { email: "doctor@icmr.gov.in",    passwords: ["Doctor@123",    "password123", "doctor123"],    name: "Dr. A. Sharma",          role: "doctor"    },
  { email: "admin@icmr.gov.in",     passwords: ["Admin@123",     "password123", "admin123"],     name: "Admin Officer",          role: "admin"     },
  { email: "lab@icmr.gov.in",       passwords: ["Lab@123",       "password123", "lab123"],       name: "R. Verma (Lab Tech)",    role: "lab"       },
  { email: "reception@icmr.gov.in", passwords: ["Reception@123", "password123", "reception123"], name: "P. Singh (Reception)",   role: "reception" },
];

// Simple in-memory throttle for failed logins (per email+IP). Enough to stop
// casual brute-forcing on a single-node deployment; swap for Redis if scaled out.
const FAILED_ATTEMPT_LIMIT = 8;
const LOCKOUT_MS = 15 * 60 * 1000;
const failedLogins = new Map();

const throttleKey = (email, ip) => `${(email || "").toLowerCase()}|${ip}`;

const isLockedOut = (key) => {
  const entry = failedLogins.get(key);
  if (!entry) return false;
  if (Date.now() - entry.first > LOCKOUT_MS) {
    failedLogins.delete(key);
    return false;
  }
  return entry.count >= FAILED_ATTEMPT_LIMIT;
};

const recordFailure = (key) => {
  const entry = failedLogins.get(key);
  if (!entry || Date.now() - entry.first > LOCKOUT_MS) {
    failedLogins.set(key, { count: 1, first: Date.now() });
  } else {
    entry.count += 1;
  }
};

const signToken = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, process.env.JWT_SECRET, {
    expiresIn: "7d"
  });

const toPublicUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  phone: row.phone || "",
  bio: row.bio || "",
  avatar: row.avatar || ""
});

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, phone, role: requestedRole } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "name, email and password are required" });
    }
    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPassword = String(password).trim();
    const cleanPhone = phone ? String(phone).trim() : null;

    if (!EMAIL_RE.test(cleanEmail)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }
    if (cleanPassword.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
    }

    const ALLOWED_ROLES = ["admin", "doctor", "lab", "reception"];
    const normalizedRequestedRole = (requestedRole || "").toLowerCase().replace("receptionist", "reception").replace("lab technician", "lab");
    const role = ALLOWED_ROLES.includes(normalizedRequestedRole)
      ? normalizedRequestedRole
      : cleanEmail.includes("admin")
      ? "admin"
      : cleanEmail.includes("lab")
      ? "lab"
      : cleanEmail.includes("doctor")
      ? "doctor"
      : "reception";

    const passwordHash = await bcrypt.hash(cleanPassword, 10);

    let userId = Date.now();
    try {
      const [existing] = await pool.query("SELECT id FROM users WHERE LOWER(TRIM(email)) = LOWER(?)", [cleanEmail]);
      if (existing.length > 0) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }
      const [result] = await pool.query(
        "INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)",
        [cleanName, cleanEmail, passwordHash, role, cleanPhone]
      );
      userId = result.insertId;
    } catch (dbErr) {
      console.warn("[auth] MySQL query error during register, falling back to server JSON store:", dbErr.message);
      if (findUserFallbackByEmail(cleanEmail)) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }
    }

    const user = { id: userId, name: cleanName, email: cleanEmail, role, phone: cleanPhone || "", bio: "", avatar: "" };
    saveUserFallback({ ...user, password_hash: passwordHash });

    const token = signToken(user);
    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error("register error:", err.message);
    res.status(500).json({ message: "Registration failed" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const rawEmail = req.body.email;
    const rawPassword = req.body.password;
    if (!rawEmail || !rawPassword) {
      return res.status(400).json({ message: "email and password are required" });
    }
    const email = String(rawEmail).trim();
    const password = String(rawPassword).trim();

    const key = throttleKey(email, req.ip);
    if (isLockedOut(key)) {
      return res.status(429).json({
        message: "Too many failed login attempts. Please try again in 15 minutes."
      });
    }

    let user = null;
    let dbAvailable = false;
    try {
      const [rows] = await pool.query(
        "SELECT * FROM users WHERE LOWER(TRIM(email)) = LOWER(?)",
        [email]
      );
      if (rows && rows.length > 0) {
        user = rows[0];
      }
      dbAvailable = true;
    } catch (dbErr) {
      console.warn("[auth] MySQL query error during login, checking server fallback:", dbErr.message);
    }

    if (!user) {
      const fallbackUser = findUserFallbackByEmail(email);
      if (fallbackUser) {
        user = fallbackUser;
      }
    }

    const demoMatch = DEMO_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === email.toLowerCase() && a.passwords.includes(password)
    );

    if (user) {
      let match = false;
      if (user.password_hash) {
        try {
          match = await bcrypt.compare(password, user.password_hash);
        } catch {
          match = false;
        }

        // Support plain-text match fallback (and auto-upgrade to bcrypt hash)
        if (!match && user.password_hash === password) {
          match = true;
          if (dbAvailable) {
            try {
              const upgradedHash = await bcrypt.hash(password, 10);
              await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [upgradedHash, user.id]);
            } catch (e) {
              console.warn("Failed to upgrade password hash:", e.message);
            }
          }
        }
      }

      if (!match && demoMatch) {
        match = true;
      }

      if (!match) {
        recordFailure(key);
        return res.status(401).json({ message: "Invalid email or password" });
      }
    } else if (demoMatch) {
      user = { id: `demo_${demoMatch.role}`, name: demoMatch.name, email: demoMatch.email, role: demoMatch.role, phone: "", bio: "", avatar: "" };
      if (dbAvailable) {
        try {
          const passHash = await bcrypt.hash(password, 10);
          const [insertRes] = await pool.query(
            "INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)",
            [demoMatch.name, demoMatch.email, passHash, demoMatch.role, ""]
          );
          user.id = insertRes.insertId;
        } catch {}
      }
    } else {
      recordFailure(key);
      return res.status(401).json({ message: "Invalid email or password" });
    }

    failedLogins.delete(key);
    const token = signToken(user);
    res.json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error("login error:", err.message);
    res.status(500).json({ message: "Login failed" });
  }
});

router.get("/doctors", async (req, res) => {
  try {
    try {
      const [rows] = await pool.query("SELECT id, name, email, role, phone, bio, avatar FROM users WHERE role = 'doctor'");
      if (rows && rows.length > 0) {
        return res.json({ doctors: rows.map(toPublicUser) });
      }
    } catch (e) {
      console.warn("[auth] MySQL /doctors query failed, using fallback:", e.message);
    }
    const fallbackDoctors = getUsersFallback().filter((u) => u.role === "doctor").map(toPublicUser);
    res.json({ doctors: fallbackDoctors });
  } catch (err) {
    console.error("doctors list error:", err.message);
    res.status(500).json({ message: "Failed to load doctors" });
  }
});

router.get("/me", authRequired, async (req, res) => {
  try {
    if (typeof req.user.id === "string" && req.user.id.startsWith("demo_")) {
      return res.json({
        user: {
          id: req.user.id,
          name: req.user.name || "Demo User",
          email: req.user.email,
          role: req.user.role || "doctor",
          phone: "",
          bio: "",
          avatar: ""
        }
      });
    }
    try {
      const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [req.user.id]);
      if (rows && rows[0]) {
        return res.json({ user: toPublicUser(rows[0]) });
      }
    } catch (e) {
      console.warn("[auth] /me query failed, checking fallback:", e.message);
    }
    const fallback = findUserFallbackByEmail(req.user.email);
    if (fallback) {
      return res.json({ user: toPublicUser(fallback) });
    }
    res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } });
  } catch (err) {
    console.error("me error:", err.message);
    res.status(500).json({ message: "Failed to load profile" });
  }
});

router.put("/profile", authRequired, async (req, res) => {
  try {
    const { name, phone, bio, avatar, currentPassword, newPassword } = req.body;

    if (newPassword) {
      const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [req.user.id]);
      const existing = rows[0];
      if (!existing) return res.status(404).json({ message: "User not found" });
      const match = currentPassword && (await bcrypt.compare(currentPassword, existing.password_hash));
      if (!match) return res.status(401).json({ message: "Current password is incorrect" });
      const newHash = await bcrypt.hash(newPassword, 10);
      await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [newHash, req.user.id]);
    }

    await pool.query(
      "UPDATE users SET name = COALESCE(?, name), phone = ?, bio = ?, avatar = ? WHERE id = ?",
      [name || null, phone ?? null, bio ?? null, avatar ?? null, req.user.id]
    );
    const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [req.user.id]);
    res.json({ user: toPublicUser(rows[0]) });
  } catch (err) {
    console.error("profile update error:", err.message);
    res.status(500).json({ message: "Profile update failed" });
  }
});

// ─── DEMO / OFFLINE TOKEN ENDPOINT ───────────────────────────────────────────
router.post("/demo-token", (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ message: "email and password are required" });
  }
  const match = DEMO_ACCOUNTS.find(
    (a) => a.email.toLowerCase() === email.toLowerCase() && a.passwords.includes(password)
  );
  if (match) {
    const demoUser = { id: `demo_${match.role}`, email: match.email, name: match.name, role: match.role };
    const token = jwt.sign(demoUser, process.env.JWT_SECRET, { expiresIn: "7d" });
    return res.json({ token, user: demoUser });
  }
  const fallback = findUserFallbackByEmail(email);
  if (fallback) {
    let isMatch = false;
    try {
      isMatch = bcrypt.compareSync(password, fallback.password_hash) || fallback.password_hash === password;
    } catch {}
    if (isMatch) {
      const token = signToken(fallback);
      return res.json({ token, user: toPublicUser(fallback) });
    }
  }
  return res.status(401).json({ message: "Invalid demo credentials" });
});

module.exports = router;
