import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    role: "doctor",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "mobile") {
      const digitsOnly = value.replace(/\D/g, "").slice(0, 10);
      setFormData((prev) => ({ ...prev, mobile: digitsOnly }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }

    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    setGeneralError("");
  };

  const validate = () => {
    const err = {};
    const nameTrimmed = (formData.name || "").trim();
    const emailTrimmed = (formData.email || "").trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const mobileDigits = (formData.mobile || "").replace(/\D/g, "");

    if (!nameTrimmed) {
      err.name = "Full name is required.";
    } else if (nameTrimmed.length < 2) {
      err.name = "Full name must be at least 2 characters.";
    } else if (!/^[a-zA-Z\s.'-]+$/.test(nameTrimmed)) {
      err.name = "Full name should contain letters, spaces, and dots only.";
    }

    if (!mobileDigits) {
      err.mobile = "Mobile number is required.";
    } else if (mobileDigits.length !== 10) {
      err.mobile = `Mobile number must be exactly 10 digits (currently ${mobileDigits.length}).`;
    } else if (!/^[6-9]\d{9}$/.test(mobileDigits)) {
      err.mobile = "Mobile number must start with 6, 7, 8, or 9.";
    }

    if (!emailTrimmed) {
      err.email = "Email address is required.";
    } else if (!emailRegex.test(emailTrimmed)) {
      err.email = "Please enter a valid email address.";
    }

    if (!formData.password) {
      err.password = "Password is required.";
    } else if (formData.password.length < 6) {
      err.password = "Password must be at least 6 characters long.";
    }

    if (!formData.confirmPassword) {
      err.confirmPassword = "Please confirm your password.";
    } else if (formData.password !== formData.confirmPassword) {
      err.confirmPassword = "Passwords do not match.";
    }

    return err;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setGeneralError("");

    const result = await register(
      formData.name.trim(),
      formData.email.trim(),
      formData.password,
      formData.mobile,
      formData.role
    );
    setSubmitting(false);

    if (result && result.success) {
      navigate("/dashboard", { replace: true });
    } else {
      setGeneralError((result && result.message) || "Failed to create account");
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f1f5f9", padding: "1.5rem" }}>
      <form onSubmit={onSubmit} className="card" style={{ width: "100%", maxWidth: 420, padding: "1.75rem" }} noValidate>
        <h2 style={{ margin: "0 0 1rem 0" }}>Register Account</h2>
        {generalError && (
          <div style={{ color: "#dc2626", background: "#fef2f2", padding: "8px 12px", borderRadius: 6, marginBottom: 12, fontSize: "0.875rem" }}>
            {generalError}
          </div>
        )}

        <div style={{ display: "grid", gap: 12 }}>
          <div>
            <input
              className={`input ${errors.name ? "is-invalid" : ""}`}
              placeholder="Full Name"
              name="name"
              maxLength={60}
              value={formData.name}
              onChange={handleChange}
            />
            {errors.name && <div style={{ color: "#dc2626", fontSize: "0.75rem", marginTop: 4 }}>{errors.name}</div>}
          </div>

          <div>
            <input
              className={`input ${errors.mobile ? "is-invalid" : ""}`}
              placeholder="Mobile Number (10 digits)"
              name="mobile"
              type="tel"
              maxLength={10}
              inputMode="numeric"
              value={formData.mobile}
              onChange={handleChange}
            />
            {errors.mobile && <div style={{ color: "#dc2626", fontSize: "0.75rem", marginTop: 4 }}>{errors.mobile}</div>}
          </div>

          <div>
            <select
              className="input"
              name="role"
              value={formData.role}
              onChange={handleChange}
              style={{ width: "100%" }}
            >
              <option value="doctor">Medical Doctor / Oncologist</option>
              <option value="reception">Hospital Reception / Intake</option>
              <option value="lab">Laboratory Specialist</option>
              <option value="admin">Health Admin</option>
            </select>
          </div>

          <div>
            <input
              className={`input ${errors.email ? "is-invalid" : ""}`}
              type="email"
              placeholder="Email Address"
              name="email"
              value={formData.email}
              onChange={handleChange}
            />
            {errors.email && <div style={{ color: "#dc2626", fontSize: "0.75rem", marginTop: 4 }}>{errors.email}</div>}
          </div>

          <div>
            <input
              className={`input ${errors.password ? "is-invalid" : ""}`}
              type="password"
              placeholder="Password (min 6 characters)"
              name="password"
              value={formData.password}
              onChange={handleChange}
            />
            {errors.password && <div style={{ color: "#dc2626", fontSize: "0.75rem", marginTop: 4 }}>{errors.password}</div>}
          </div>

          <div>
            <input
              className={`input ${errors.confirmPassword ? "is-invalid" : ""}`}
              type="password"
              placeholder="Confirm Password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
            />
            {errors.confirmPassword && <div style={{ color: "#dc2626", fontSize: "0.75rem", marginTop: 4 }}>{errors.confirmPassword}</div>}
          </div>

          <button className="button" type="submit" disabled={submitting} style={{ marginTop: 6 }}>
            {submitting ? "Creating account..." : "Create account"}
          </button>

          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem", marginTop: 8 }}>
            <Link to="/login">Back to login</Link>
            <Link to="/">Back to Home</Link>
          </div>
        </div>
      </form>
    </div>
  );
}