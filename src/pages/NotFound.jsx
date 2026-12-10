import React from "react";
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f1f5f9", padding: "24px" }}>
      <div style={{ background: "#ffffff", padding: "32px", borderRadius: "12px", border: "1px solid #e2e8f0", maxWidth: "480px", textAlign: "center" }}>
        <h1 style={{ fontSize: "48px", margin: "0 0 8px 0", color: "var(--ux4g-primary, #0b4f8a)" }}>404</h1>
        <h2 style={{ margin: "0 0 8px 0", color: "#1e293b" }}>Page Not Found</h2>
        <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "20px" }}>
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link to="/dashboard" className="ux4g-btn ux4g-btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
