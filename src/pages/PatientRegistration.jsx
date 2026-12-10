import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import { savePatient } from "../utils/patientStorage";
import { FaUserPlus, FaArrowLeft, FaIdCard, FaExclamationCircle } from "react-icons/fa";

const PatientRegistration = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    name: "",
    tobacco: "",
    age: "",
    gender: "",
    contact: "",
    email: "",
    symptoms: ""
  });
  const [errors, setErrors] = useState({});

  const handleMobileChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 10);
    setFormData({ ...formData, contact: value });
    if (errors.contact) {
      setErrors({ ...errors, contact: "" });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.name || !formData.name.trim()) {
      errs.name = t("errors.nameRequired") || "Patient full name is required.";
    }
    if (!formData.tobacco) {
      // errs.tobacco = t("reg_tobacco_error") || "Tobacco consumption history is required.";
      errs.tobacco = "Tobacco consumption history is required.";
    }
    if (!formData.age || Number(formData.age) < 1 || Number(formData.age) > 120) {
      // errs.age = t("reg_age_error") || "Please enter a valid age between 1 and 120.";
      errs.age = "Please enter a valid age between 1 and 120.";
    }
    if (!formData.gender) {
      // errs.gender = t("reg_gender_error") || "Gender selection is required.";
      errs.gender = "Gender selection is required.";
    }

    const cleanMobile = (formData.contact || "").replace(/\D/g, "");
    if (!cleanMobile) {
      // errs.contact = t("reg_mobile_req") || "Mobile contact number is required.";
      errs.contact = "Mobile contact number is required.";
    } else if (cleanMobile.length !== 10) {
      // errs.contact = t("reg_mobile_digits") || "Mobile number must be exactly 10 digits.";
      errs.contact = "Mobile number must be exactly 10 digits.";
    }

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        errs.email = t("errors.invalidEmail") || "Please enter a valid email address.";
      }
    }

    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const newId = "PAT-2026-" + Math.floor(1000 + Math.random() * 9000);
    const newPatient = {
      id: newId,
      name: formData.name,
      age: Number(formData.age),
      gender: formData.gender,
      ageSex: `${formData.age}${formData.gender ? formData.gender[0].toUpperCase() : ""}`,
      contact: formData.contact,
      email: formData.email,
      tobacco: formData.tobacco,
      riskCategory:
        formData.tobacco === "Yes" ? "High Risk (Tobacco User)" : "Moderate Risk",
      symptoms: formData.symptoms,
      date: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }),
      createdAt: Date.now(),
      imageSrc: "",
      verificationStatus: "Draft",
      annotations: []
    };

    await savePatient(newPatient);

    alert(`Patient ${formData.name} (${newId}) registered successfully!`);
    navigate(`/patients`);
  };

  return (
    <Layout>
      <div className="patient-registration-container">
        {/* PAGE HEADER */}
        <div className="page-header" style={{ marginBottom: "1.5rem" }}>
          <div>
            <h2 className="page-header-title">{t("reg_header_title") || "Patient OPD Registration"}</h2>
            <p className="page-header-subtitle">
              {t("reg_header_subtitle") || "Register a new patient into the ICMR Oral Oncology Registry for triage and AI examination"}
            </p>
          </div>
          <button
            type="button"
            className="ux4g-btn ux4g-btn-ghost ux4g-btn-sm"
            onClick={() => navigate("/patients")}
          >
            <FaArrowLeft /> {t("reg_back_btn") || "Back to Directory"}
          </button>
        </div>

        {/* PROFESSIONAL WHITE CARD FORM CONTAINER */}
        <div
          className="ux4g-card"
          style={{
            padding: "2.5rem",
            borderRadius: "12px",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
            backgroundColor: "#ffffff",
          }}
        >
         {/* <div className="ux4g-card-header" style={{ marginBottom: "2rem", paddingBottom: "1rem" }}>
            <h3 className="ux4g-card-title" style={{ fontSize: "1.25rem", color: "var(--ux4g-primary)" }}>
              <FaIdCard style={{ marginRight: "8px" }} /> {t("reg_card_title") || "Patient Demographic & Risk Profiling Form"}
            </h3>
			  <span className="ux4g-badge ux4g-badge-primary">
              {t("reg_card_badge") || "GIGW 3.0 OPD Registry Intake"}
            </span> 
          </div>*/}

          <form onSubmit={handleSubmit} noValidate>
            {/* ROW 1: Patient Full Name + Tobacco History */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem", marginBottom: "1.25rem" }}>
              <div className="ux4g-form-group">
                <label className="ux4g-label" htmlFor="reg-name">
                  {t("reg_full_name") || "Patient Full Name"} <span className="required" style={{ color: "#dc2626" }}>*</span>
                </label>
                <input
                  id="reg-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="ux4g-input"
                  placeholder={t("reg_full_name_ph") || "e.g. Ramesh Kumar"}
                  style={{
                    borderColor: errors.name ? "#dc2626" : undefined,
                    backgroundColor: errors.name ? "#fef2f2" : undefined,
                  }}
                />
                {errors.name && (
                  <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FaExclamationCircle /> {errors.name}
                  </span>
                )}
              </div>

              <div className="ux4g-form-group">
                <label className="ux4g-label" htmlFor="reg-tobacco">
                  {t("reg_tobacco_label") || "History of Tobacco / Areca Nut Use"} <span className="required" style={{ color: "#dc2626" }}>*</span>
                </label>
                <select
                  id="reg-tobacco"
                  name="tobacco"
                  value={formData.tobacco}
                  onChange={handleChange}
                  className="ux4g-select"
                  style={{
                    borderColor: errors.tobacco ? "#dc2626" : undefined,
                    backgroundColor: errors.tobacco ? "#fef2f2" : undefined,
                  }}
                >
                  <option value="">{t("reg_tobacco_select") || "Select Tobacco History"}</option>
                  <option value="Yes">{t("reg_tobacco_yes") || "Yes (Active User - Chewing/Smoking)"}</option>
                  <option value="Former User">{t("reg_tobacco_former") || "Former User (Quit > 1 yr)"}</option>
                  <option value="No">{t("reg_tobacco_no") || "No Tobacco Consumption"}</option>
                </select>
                {errors.tobacco && (
                  <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FaExclamationCircle /> {errors.tobacco}
                  </span>
                )}
              </div>
            </div>

            {/* ROW 2: Age + Gender */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem", marginBottom: "1.25rem" }}>
              <div className="ux4g-form-group">
                <label className="ux4g-label" htmlFor="reg-age">
                  {t("reg_age_label") || "Age (in years)"} <span className="required" style={{ color: "#dc2626" }}>*</span>
                </label>
                <input
                  id="reg-age"
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  className="ux4g-input"
                  placeholder={t("reg_age_ph") || "e.g. 52"}
                  min="1"
                  max="120"
                  style={{
                    borderColor: errors.age ? "#dc2626" : undefined,
                    backgroundColor: errors.age ? "#fef2f2" : undefined,
                  }}
                />
                {errors.age && (
                  <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FaExclamationCircle /> {errors.age}
                  </span>
                )}
              </div>

              <div className="ux4g-form-group">
                <label className="ux4g-label" htmlFor="reg-gender">
                  {t("reg_gender_label") || "Gender"} <span className="required" style={{ color: "#dc2626" }}>*</span>
                </label>
                <select
                  id="reg-gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="ux4g-select"
                  style={{
                    borderColor: errors.gender ? "#dc2626" : undefined,
                    backgroundColor: errors.gender ? "#fef2f2" : undefined,
                  }}
                >
                  <option value="">{t("reg_gender_select") || "Select Gender"}</option>
                  <option value="Male">{t("reg_gender_male") || "Male"}</option>
                  <option value="Female">{t("reg_gender_female") || "Female"}</option>
                  <option value="Other">{t("reg_gender_other") || "Other"}</option>
                </select>
                {errors.gender && (
                  <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FaExclamationCircle /> {errors.gender}
                  </span>
                )}
              </div>
            </div>

            {/* ROW 3: Contact Number + Email */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem", marginBottom: "1.25rem" }}>
              <div className="ux4g-form-group">
                <label className="ux4g-label" htmlFor="reg-contact">
                  {t("reg_contact_label") || "Mobile Contact Number"} <span className="required" style={{ color: "#dc2626" }}>*</span>
                </label>
                <input
                  id="reg-contact"
                  type="tel"
                  name="contact"
                  value={formData.contact}
                  onChange={handleMobileChange}
                  className="ux4g-input"
                  placeholder={t("reg_contact_ph") || "10-digit mobile number"}
                  maxLength="10"
                  style={{
                    borderColor: errors.contact ? "#dc2626" : undefined,
                    backgroundColor: errors.contact ? "#fef2f2" : undefined,
                  }}
                />
                {errors.contact ? (
                  <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FaExclamationCircle /> {errors.contact}
                  </span>
                ) : (
                  <small style={{ color: "#64748b", fontSize: "0.75rem", marginTop: "2px" }}>
                    Numbers only (Exactly 10 digits)
                  </small>
                )}
              </div>

              <div className="ux4g-form-group">
                <label className="ux4g-label" htmlFor="reg-email">
                  {t("reg_email_label") || "Patient / Guardian Email (Optional)"}
                </label>
                <input
                  id="reg-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="ux4g-input"
                  placeholder={t("reg_email_ph") || "name@example.com"}
                  style={{
                    borderColor: errors.email ? "#dc2626" : undefined,
                    backgroundColor: errors.email ? "#fef2f2" : undefined,
                  }}
                />
                {errors.email && (
                  <span className="ux4g-form-error" style={{ color: "#dc2626", fontSize: "0.8125rem", marginTop: "4px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FaExclamationCircle /> {errors.email}
                  </span>
                )}
              </div>
            </div>

            {/* ROW 4: Primary Symptoms Noticed */}
            <div style={{ marginBottom: "1.5rem" }}>
              <div className="ux4g-form-group">
                <label className="ux4g-label" htmlFor="reg-symptoms">
                  {t("reg_symptoms_label") || "Primary Symptoms Noticed"}
                </label>
                <select
                  id="reg-symptoms"
                  name="symptoms"
                  value={formData.symptoms}
                  onChange={handleChange}
                  className="ux4g-select"
                >
                  <option value="">{t("reg_symptoms_select") || "Select Observed Symptom"}</option>
                  <option value="White patch (Leukoplakia)">{t("reg_symptoms_leukoplakia") || "White patch (Leukoplakia)"}</option>
                  <option value="Red patch (Erythroplakia)">{t("reg_symptoms_erythroplakia") || "Red patch (Erythroplakia)"}</option>
                  <option value="Non-healing ulcer">{t("reg_symptoms_ulcer") || "Non-healing ulcer (> 2 weeks)"}</option>
                  <option value="Swelling or thickening">{t("reg_symptoms_swelling") || "Swelling or mucosal thickening"}</option>
                  <option value="Pain or difficulty chewing">{t("reg_symptoms_pain") || "Pain or difficulty chewing"}</option>
                  <option value="Other">{t("reg_symptoms_other") || "Other mucosal irregularity"}</option>
                </select>
              </div>
            </div>

            {/* SUBMIT BUTTON */}
            <div style={{ display: "flex", justifyContent: "center", marginTop: "2rem" }}>
              <button type="submit" className="ux4g-btn ux4g-btn-primary ux4g-btn-lg">
                <FaUserPlus /> {t("reg_submit_btn") || "Complete Registration & Open Directory"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default PatientRegistration;