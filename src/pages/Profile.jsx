import React, { useState, useEffect, useRef } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../services/api";
import "./Profile.css";

const ROLE_LABELS = {
  admin: "Administrator",
  doctor: "Medical Doctor",
  lab: "Lab Technician",
  reception: "Reception Staff",
};

const ROLE_COLORS = {
  admin:     { bg: "#fef3c7", color: "#92400e", border: "#fbbf24" },
  doctor:    { bg: "#dbeafe", color: "#1e40af", border: "#3b82f6" },
  lab:       { bg: "#d1fae5", color: "#065f46", border: "#10b981" },
  reception: { bg: "#ede9fe", color: "#5b21b6", border: "#8b5cf6" },
};

function getInitials(name) {
  if (!name) return "U";
  return name.trim().split(/\s+/).map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

function buildFields(u) {
  return {
    name:            u.name            || "",
    email:           u.email           || "",
    phone:           u.phone           || "",
    bio:             u.bio             || "",
    avatar:          u.avatar          || "",
    currentPassword: "",
    newPassword:     "",
    confirmPassword: "",
  };
}

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const fileInputRef = useRef(null);

  const [form,        setForm]        = useState(buildFields({}));
  const [savedFields, setSavedFields] = useState(null);      // snapshot for Reset
  const [profileLoading, setProfileLoading] = useState(true);

  const [toast,               setToast]               = useState(null);
  const [saving,              setSaving]              = useState(false);
  const [avatarPreview,       setAvatarPreview]       = useState("");
  const [showPasswordSection, setShowPasswordSection] = useState(false);

  // ─── Initialise from AuthContext immediately (instant, no flash) ──────────
  useEffect(() => {
    if (!user) return;
    const f = buildFields(user);
    setForm(f);
    setSavedFields(f);
    setAvatarPreview(user.avatar || "");
    setProfileLoading(false);
  }, [user]);

  // ─── Then refresh from backend to pick up any newer saved data ───────────
  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      try {
        const res = await authApi.getCurrentUser();
        if (!cancelled && res && res.user) {
          const f = buildFields(res.user);
          setForm(f);
          setSavedFields(f);
          setAvatarPreview(res.user.avatar || "");
        }
      } catch (_) {
        // backend offline – keep whatever came from AuthContext
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    };
    refresh();
    return () => { cancelled = true; };
  }, []); // run once on mount

  // ─── Helpers ─────────────────────────────────────────────────────────────
  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("error", "Avatar image must be under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => {
      setAvatarPreview(evt.target.result);
      setForm(prev => ({ ...prev, avatar: evt.target.result }));
    };
    reader.readAsDataURL(file);
  };

  // ─── Save ────────────────────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();

    if (showPasswordSection && form.newPassword) {
      if (form.newPassword.length < 6) {
        showToast("error", "New password must be at least 6 characters.");
        return;
      }
      if (form.newPassword !== form.confirmPassword) {
        showToast("error", "New password and confirmation do not match.");
        return;
      }
      if (!form.currentPassword) {
        showToast("error", "Please enter your current password to change it.");
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        name:   form.name,
        phone:  form.phone,
        bio:    form.bio,
        avatar: form.avatar,
      };
      if (showPasswordSection && form.newPassword) {
        payload.currentPassword = form.currentPassword;
        payload.newPassword     = form.newPassword;
      }

      const result = await updateProfile(payload);

      if (result.success) {
        const snap = { ...form, currentPassword: "", newPassword: "", confirmPassword: "" };
        setSavedFields(snap);
        setForm(snap);
        showToast("success", result.fallback
          ? "Profile saved locally (backend offline)."
          : "Profile updated successfully!");
        setShowPasswordSection(false);
      } else {
        showToast("error", result.message || "Failed to save profile.");
      }
    } catch (err) {
      showToast("error", err.message || "An error occurred while saving.");
    } finally {
      setSaving(false);
    }
  };

  // ─── Reset ───────────────────────────────────────────────────────────────
  const handleReset = () => {
    if (!savedFields) return;
    setForm({ ...savedFields });
    setAvatarPreview(savedFields.avatar || "");
    setShowPasswordSection(false);
    showToast("success", "Form reset to last saved values.");
  };

  // ─── Derived ─────────────────────────────────────────────────────────────
  const roleStyle = ROLE_COLORS[user?.role] || ROLE_COLORS.reception;

  const isDirty = savedFields && (
    form.name   !== savedFields.name   ||
    form.phone  !== savedFields.phone  ||
    form.bio    !== savedFields.bio    ||
    form.avatar !== savedFields.avatar
  );

  // ─── Skeleton ────────────────────────────────────────────────────────────
  if (profileLoading) {
    return (
      <Layout>
        <div className="page-header">
          <h2 className="page-header-title">My Profile</h2>
          <p className="page-header-sub">Manage your account information and preferences</p>
        </div>
        <div className="profile-skeleton-layout">
          <div className="profile-skeleton-sidebar">
            <div className="skel skel--circle" />
            <div className="skel skel--line" style={{ width: "70%", marginTop: 16 }} />
            <div className="skel skel--pill" style={{ marginTop: 8 }} />
            <div className="skel skel--line" style={{ width: "55%", marginTop: 8 }} />
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
            {[1, 2].map(i => (
              <div key={i} className="profile-card">
                <div className="skel skel--line" style={{ width: "40%", height: 22 }} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 20 }}>
                  {[1, 2, 3, 4].map(j => (
                    <div key={j} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <div className="skel skel--line" style={{ width: "40%", height: 12 }} />
                      <div className="skel skel--line" style={{ height: 40 }} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  // ─── Render ──────────────────────────────────────────────────────────────
  return (
    <Layout>
      <div className="page-header">
        <h2 className="page-header-title">My Profile</h2>
        <p className="page-header-sub">Manage your account information and preferences</p>
      </div>

      {/* Toast notification */}
      {toast && (
        <div className={`profile-toast profile-toast--${toast.type}`}>
          <span className="profile-toast-icon">{toast.type === "success" ? "✓" : "✕"}</span>
          {toast.msg}
        </div>
      )}

      <form className="profile-layout" onSubmit={handleSave} noValidate>

        {/* ── LEFT SIDEBAR ── */}
        <aside className="profile-sidebar">
          <div className="profile-avatar-section">

            {/* Avatar */}
            <div
              className="profile-avatar-wrap"
              onClick={handleAvatarClick}
              title="Click to change photo"
            >
              {avatarPreview ? (
                <img src={avatarPreview} alt="Profile" className="profile-avatar-img" />
              ) : (
                <div className="profile-avatar-initials">
                  {getInitials(form.name || user?.name)}
                </div>
              )}
              <div className="profile-avatar-overlay">
                <span>📷</span>
                <small>Change Photo</small>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleAvatarChange}
            />

            <div className="profile-avatar-name">{form.name || "—"}</div>

            <div
              className="profile-role-badge"
              style={{
                background: roleStyle.bg,
                color:      roleStyle.color,
                border:     `1px solid ${roleStyle.border}`,
              }}
            >
              {ROLE_LABELS[user?.role] || user?.role || "User"}
            </div>

            <div className="profile-email-display">{form.email}</div>
          </div>

          {isDirty && (
            <div className="profile-unsaved-badge">● Unsaved changes</div>
          )}
        </aside>

        {/* ── RIGHT PANELS ── */}
        <div className="profile-panels">

          {/* Personal Information */}
          <section className="profile-card">
            <div className="profile-card-header">
              <span className="profile-card-icon">👤</span>
              <h3>Personal Information</h3>
            </div>
            <div className="profile-grid">

              <div className="profile-field">
                <label htmlFor="prof-name">Full Name <span className="req">*</span></label>
                <input
                  id="prof-name"
                  className="profile-input"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Dr. Ramesh Kumar"
                  required
                />
              </div>

              <div className="profile-field">
                <label htmlFor="prof-email">Email Address</label>
                <input
                  id="prof-email"
                  className="profile-input profile-input--readonly"
                  name="email"
                  type="email"
                  value={form.email}
                  readOnly
                  title="Email cannot be changed"
                />
                <small className="profile-field-hint">Email cannot be changed</small>
              </div>

              <div className="profile-field">
                <label htmlFor="prof-phone">Phone Number</label>
                <input
                  id="prof-phone"
                  className="profile-input"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 9876543210"
                />
              </div>

              <div className="profile-field profile-field--full">
                <label htmlFor="prof-bio">Bio / About</label>
                <textarea
                  id="prof-bio"
                  className="profile-input profile-textarea"
                  name="bio"
                  value={form.bio}
                  onChange={handleChange}
                  placeholder="Brief description about yourself, your specialisation, research interests…"
                  rows={3}
                />
              </div>

            </div>
          </section>

          {/* Security / Change Password */}
          <section className="profile-card">
            <div className="profile-card-header">
              <span className="profile-card-icon">🔒</span>
              <h3>Security</h3>
              <button
                type="button"
                className={`profile-toggle-btn ${showPasswordSection ? "active" : ""}`}
                onClick={() => setShowPasswordSection(v => !v)}
              >
                {showPasswordSection ? "Cancel" : "Change Password"}
              </button>
            </div>

            {!showPasswordSection && (
              <p className="profile-pwd-hint">
                Click "Change Password" to update your credentials.
              </p>
            )}

            {showPasswordSection && (
              <div className="profile-grid">
                <div className="profile-field profile-field--full">
                  <label htmlFor="prof-cur-pwd">Current Password</label>
                  <input
                    id="prof-cur-pwd"
                    className="profile-input"
                    name="currentPassword"
                    type="password"
                    value={form.currentPassword}
                    onChange={handleChange}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                  />
                </div>
                <div className="profile-field">
                  <label htmlFor="prof-new-pwd">New Password</label>
                  <input
                    id="prof-new-pwd"
                    className="profile-input"
                    name="newPassword"
                    type="password"
                    value={form.newPassword}
                    onChange={handleChange}
                    placeholder="Min. 6 characters"
                    autoComplete="new-password"
                  />
                </div>
                <div className="profile-field">
                  <label htmlFor="prof-confirm-pwd">Confirm New Password</label>
                  <input
                    id="prof-confirm-pwd"
                    className={`profile-input ${
                      form.newPassword && form.confirmPassword &&
                      form.newPassword !== form.confirmPassword
                        ? "profile-input--error" : ""
                    }`}
                    name="confirmPassword"
                    type="password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                  />
                  {form.newPassword && form.confirmPassword &&
                   form.newPassword !== form.confirmPassword && (
                    <small className="profile-field-error">Passwords do not match</small>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Action Buttons */}
          <div className="profile-actions">
            <button
              type="button"
              className="profile-btn profile-btn--reset"
              onClick={handleReset}
              disabled={saving}
            >
              ↺ Reset Changes
            </button>
            <button
              type="submit"
              className="profile-btn profile-btn--save"
              disabled={saving}
            >
              {saving
                ? <><span className="profile-spinner" /> Saving…</>
                : <><span>💾</span> Save Profile</>
              }
            </button>
          </div>

        </div>
      </form>
    </Layout>
  );
}
