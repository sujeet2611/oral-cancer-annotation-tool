import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * PublicRoute prevents logged-in users from accessing guest-only routes
 * (such as Landing Page, Login, Register) and automatically redirects them
 * to the Clinical Dashboard.
 */
export default function PublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f1f5f9" }}>
        <div style={{ color: "#64748b", fontSize: "14px" }}>Loading...</div>
      </div>
    );
  }

  // If user has an active session, redirect directly to dashboard
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
