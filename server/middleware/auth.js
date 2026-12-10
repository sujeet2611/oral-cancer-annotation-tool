const jwt = require("jsonwebtoken");
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const JWT_SECRET = process.env.JWT_SECRET;

function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Authentication token required. Please log in again." });
  }

  try {
    // Primary: verify against JWT_SECRET (covers both real DB logins and
    // internally-generated offline/demo tokens that are signed with the same secret)
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch (err) {
    // Token is present but invalid/expired
    return res.status(401).json({ message: "Session expired or invalid. Please log in again." });
  }
}

// Optional middleware — attaches user if token is valid but does NOT block if missing/invalid
function authOptional(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch {
      req.user = null;
    }
  }
  next();
}

module.exports = { authRequired, authOptional };
