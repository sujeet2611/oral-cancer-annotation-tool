import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import {
  getAllPatients,
  fetchPatientsFromApi,
  setSelectedPatientId,
  deletePatient,
  downloadPatientsJSON,
  importPatientsFromFile,
  pickSharedFile,
  syncFromFile,
  cleanPatientName
} from "../utils/patientStorage";
import {
  FaUserInjured,
  FaSearch,
  FaPlus,
  FaFilter,
  FaChevronLeft,
  FaChevronRight,
  FaFileExport,
  FaFileImport,
  FaSync,
  FaLink
} from "react-icons/fa";

export default function Patients() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [patients, setPatients] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [syncStatus, setSyncStatus] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    // Initial immediate load from local cache
    setPatients(getAllPatients());

    // Fetch live data from backend API
    fetchPatientsFromApi().then((data) => {
      if (Array.isArray(data)) setPatients(data);
    });
  }, []);

  const refreshPatients = async () => {
    const freshData = await fetchPatientsFromApi();
    setPatients(freshData);
  };

  const handleLinkFile = async () => {
    const handle = await pickSharedFile();
    if (handle) {
      refreshPatients();
      setSyncStatus(i18n.language === 'hi' ? "✅ साझा फ़ाइल लिंक हो गई। फ़ाइल से डेटा सिंक हो गया।" : "✅ Shared file linked. Data synced from file.");
      setTimeout(() => setSyncStatus(""), 4000);
    }
  };

  const handleSyncFromFile = async () => {
    setSyncStatus(i18n.language === 'hi' ? "🔄 फ़ाइल से सिंक हो रहा है..." : "🔄 Syncing from file...");
    const ok = await syncFromFile();
    if (ok) {
      refreshPatients();
      setSyncStatus(i18n.language === 'hi' ? "✅ साझा फ़ाइल से सफलतापूर्वक सिंक हुआ।" : "✅ Synced successfully from shared file.");
    } else {
      setSyncStatus(i18n.language === 'hi' ? "⚠️ कोई फ़ाइल लिंक नहीं है। पहले 'लिंक फ़ाइल' का उपयोग करें।" : "⚠️ No file linked. Use \"Link File\" first.");
    }
    setTimeout(() => setSyncStatus(""), 4000);
  };

  const handleExport = () => {
    downloadPatientsJSON();
    setSyncStatus(i18n.language === 'hi' ? "✅ मरीज JSON फाइल के रूप में निर्यात किए गए।" : "✅ Patients exported as JSON file.");
    setTimeout(() => setSyncStatus(""), 3000);
  };

  const handleImport = async () => {
    try {
      const count = await importPatientsFromFile();
      refreshPatients();
      setSyncStatus(i18n.language === 'hi' ? `✅ फ़ाइल से ${count} नए मरीज रिकॉर्ड आयात किए गए।` : `✅ Imported ${count} new patient record(s) from file.`);
    } catch (err) {
      setSyncStatus(`❌ Import failed: ${err.message}`);
    }
    setTimeout(() => setSyncStatus(""), 5000);
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    const msg = i18n.language === 'hi' ? "क्या आप वाकई इस मरीज़ के रिकॉर्ड को हटाना चाहते हैं?" : "Are you sure you want to delete this patient record?";
    if (window.confirm(msg)) {
      await deletePatient(id);
      refreshPatients();
    }
  };

  const handleSelectAndAnnotate = (id) => {
    setSelectedPatientId(id);
    navigate(`/data-annotation?patientId=${id}`);
  };

  // Reset to page 1 when search or filter status changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus]);

  // Ensure patients are sorted newest-first
  const sortedPatients = [...patients].sort((a, b) => {
    if (a.createdAt && b.createdAt) {
      return b.createdAt - a.createdAt;
    }
    return 0;
  });

  // Filter patients based on search and status
  const filteredPatients = sortedPatients.filter((patient) => {
    const riskCategory = patient.riskCategory || "";
    const matchesSearch =
      (patient.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (patient.id || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      riskCategory.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (patient.symptoms && patient.symptoms.toLowerCase().includes(searchTerm.toLowerCase()));

    if (filterStatus === "all") return matchesSearch;
    if (filterStatus === "verified") return matchesSearch && patient.verificationStatus === "Verified";
    if (filterStatus === "draft") return matchesSearch && patient.verificationStatus !== "Verified";
    if (filterStatus === "high-risk")
      return matchesSearch && riskCategory.toLowerCase().includes("high");
    return matchesSearch;
  });

  // Pagination calculation
  const totalPages = Math.ceil(filteredPatients.length / ITEMS_PER_PAGE) || 1;
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedPatients = filteredPatients.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [filteredPatients.length, totalPages, currentPage]);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <Layout>
      <div className="patients-directory-container">
        {/* HEADER BAR */}
        <div className="page-header">
          <div>
            <h2 className="page-header-title">{t("dir_header_title") || "Patient Listing"}</h2>
            <p className="page-header-subtitle">
              {t("dir_header_subtitle") || "List of registered patients, oral examination findings, and verification statuses"}
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
			  {/*  <button
              type="button"
              className="ux4g-btn ux4g-btn-ghost ux4g-btn-sm"
              onClick={handleLinkFile}
              title={i18n.language === 'hi' ? "साझा फ़ाइल लिंक करें" : "Link Shared Patient Storage File"}
            >
              <FaLink /> {t("dir_link_file") || "Link File"}
            </button>
            <button
              type="button"
              className="ux4g-btn ux4g-btn-ghost ux4g-btn-sm"
              onClick={handleSyncFromFile}
              title={i18n.language === 'hi' ? "लाइव रिकॉर्ड सिंक करें" : "Sync Live Records from File"}
            >
              <FaSync /> {t("dir_sync") || "Sync"}
			  </button> */}
            <button
              type="button"
              className="ux4g-btn ux4g-btn-ghost ux4g-btn-sm"
              onClick={handleExport}
              title={i18n.language === 'hi' ? "JSON के रूप में निर्यात करें" : "Export Registry as JSON"}
            >
              <FaFileExport /> {t("dir_export") || "Export JSON"}
            </button>
            <button
              type="button"
              className="ux4g-btn ux4g-btn-ghost ux4g-btn-sm"
              onClick={handleImport}
              title={i18n.language === 'hi' ? "रिकॉर्ड आयात करें" : "Import Records"}
            >
              <FaFileImport /> {t("dir_import") || "Import"}
            </button>
            <button
              type="button"
              className="page-header-btn"
              onClick={() => navigate("/patient-registration")}
            >
              <FaPlus /> {t("dir_register_btn") || "Register Patient"}
            </button>
          </div>
        </div>

        {syncStatus && (
          <div className="ux4g-alert ux4g-alert-info" role="status" style={{ marginBottom: "1rem" }}>
            {syncStatus}
          </div>
        )}

        {/* SEARCH AND FILTER BAR */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            background: "#ffffff",
            padding: "10px 14px",
            borderRadius: "8px",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
            border: "1px solid #e2e8f0",
            marginBottom: "12px",
            flexWrap: "wrap"
          }}
        >
          {/* SEARCH INPUT */}
          <div style={{ flex: 1, minWidth: "240px", position: "relative" }}>
            <FaSearch
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
                fontSize: "13px"
              }}
            />
            <input
              type="text"
              placeholder={t("dir_search_ph") || "Search by Patient Name, ID (PAT-2026-...), or Clinical Risk..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: "100%",
                padding: "7px 12px 7px 36px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                outline: "none",
                boxSizing: "border-box"
              }}
            />
          </div>

          {/* FILTER DROPDOWN */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <FaFilter style={{ color: "var(--ux4g-primary)", fontSize: "13px" }} />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                padding: "7px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                background: "#ffffff",
                color: "#0f172a",
                cursor: "pointer",
                outline: "none"
              }}
            >
              <option value="all">{t("dir_filter_all") || "All Patients"} ({patients.length})</option>
              <option value="high-risk">{t("dir_filter_high") || "High Risk Patients"}</option>
              <option value="verified">{t("dir_filter_verified") || "Verified Annotations"}</option>
              <option value="draft">{t("dir_filter_draft") || "Draft Annotations"}</option>
            </select>
          </div>
        </div>

        {/* PATIENT TABLE */}
        {filteredPatients.length === 0 ? (
          <div className="ux4g-card text-center" style={{ padding: "40px 20px" }}>
            <FaUserInjured size={40} style={{ color: "var(--ux4g-neutral-400)", marginBottom: "1rem" }} />
            <h3 style={{ color: "var(--ux4g-neutral-700)" }}>{t("dir_no_patients") || "No Patients Found"}</h3>
            <p style={{ color: "var(--ux4g-neutral-500)", fontSize: "0.875rem" }}>
              {t("dir_no_patients_sub") || "Try adjusting your search query or filter criteria."}
            </p>
          </div>
        ) : (
          <div className="patientTableContainer" style={{ borderRadius: "8px" }}>
            <table className="patientTable">
              <thead>
                <tr>
                  <th>{t("dir_col_id") || "Patient ID"}</th>
                  <th>{t("dir_col_name") || "Name"}</th>
                  <th>{t("dir_col_age") || "Age"}</th>
                  <th>{t("dir_col_gender") || "Gender"}</th>
                  <th>{t("dir_col_risk") || "Risk Category"}</th>
                  <th>{t("dir_col_status") || "Verification Status"}</th>
                  <th>{t("dir_col_date") || "Exam Date"}</th>
                  <th>{t("dir_col_lesions") || "Lesions"}</th>
                  <th>{t("dir_col_actions") || "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {paginatedPatients.map((patient) => {
                  const annotationsCount = patient.annotations ? patient.annotations.length : 0;
                  const isVerified = patient.verificationStatus === "Verified";
                  const hasHighRisk = (patient.riskCategory || "").toLowerCase().includes("high");

                  const riskLabel = i18n.language === 'hi'
                    ? (hasHighRisk ? "उच्च जोखिम (तंबाकू उपयोगकर्ता)" : "मध्यम जोखिम")
                    : (patient.riskCategory || "Not Assessed");

                  const statusLabel = i18n.language === 'hi'
                    ? (isVerified ? "सत्यापित" : "ड्राफ्ट")
                    : patient.verificationStatus;

                  const genderLabel = i18n.language === 'hi'
                    ? (patient.gender === "Male" ? "पुरुष" : patient.gender === "Female" ? "महिला" : patient.gender)
                    : patient.gender;

                  return (
                    <tr key={patient.id}>
                      <td style={{ fontWeight: "700", color: "var(--ux4g-primary)" }}>{patient.id}</td>
                      <td style={{ fontWeight: "600" }}>{cleanPatientName(patient.name)}</td>
                      <td>{patient.age}</td>
                      <td>{genderLabel}</td>
                      <td>
                        <span className={hasHighRisk ? "riskHigh" : "riskLow"}>
                          {riskLabel}
                        </span>
                      </td>
                      <td>
                        <span className={isVerified ? "statusVerified" : "statusDraft"}>
                          {statusLabel}
                        </span>
                      </td>
                      <td>{patient.date}</td>
                      <td style={{ fontWeight: "700" }}>{annotationsCount}</td>
                      <td>
                        <div className="tableButtons">
                          <button
                            type="button"
                            className="btnOpen"
                            onClick={() => handleSelectAndAnnotate(patient.id)}
                            title={i18n.language === 'hi' ? "एनोटेशन स्टूडियो में खोलें" : "Open in Annotation Studio"}
                          >
                            {t("dir_btn_view") || "View & Annotate"}
                          </button>
                          <button
                            type="button"
                            className="btnDelete"
                            onClick={(e) => handleDelete(patient.id, e)}
                            title={i18n.language === 'hi' ? "रिकॉर्ड हटाएं" : "Delete Record"}
                          >
                            {t("dir_btn_delete") || "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION BAR */}
        {filteredPatients.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 14px",
              background: "#ffffff",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
              marginTop: "10px",
              boxShadow: "0 2px 6px rgba(0, 0, 0, 0.03)",
              flexWrap: "wrap",
              gap: "10px"
            }}
          >
            <div style={{ fontSize: "13px", color: "#64748b", fontWeight: "500" }}>
              {t("dir_showing") || "Showing"}{" "}
              <strong style={{ color: "#0f172a" }}>{startIndex + 1}</strong>{" "}
              {t("dir_to") || "to"}{" "}
              <strong style={{ color: "#0f172a" }}>
                {Math.min(startIndex + ITEMS_PER_PAGE, filteredPatients.length)}
              </strong>{" "}
              {t("dir_of") || "of"}{" "}
              <strong style={{ color: "#0f172a" }}>{filteredPatients.length}</strong>{" "}
              {t("dir_patients_count") || "patients"}
            </div>

            {totalPages > 1 && (
              <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: currentPage === 1 ? "#f8fafc" : "#ffffff",
                    color: currentPage === 1 ? "#94a3b8" : "#1e293b",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: currentPage === 1 ? "not-allowed" : "pointer"
                  }}
                >
                  <FaChevronLeft style={{ fontSize: "10px" }} /> {t("dir_prev") || "Prev"}
                </button>

                {getPageNumbers().map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    style={{
                      padding: "5px 10px",
                      borderRadius: "6px",
                      border: pageNum === currentPage ? "1px solid var(--ux4g-primary)" : "1px solid #cbd5e1",
                      background: pageNum === currentPage ? "var(--ux4g-primary)" : "#ffffff",
                      color: pageNum === currentPage ? "#ffffff" : "#334155",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: "pointer"
                    }}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: currentPage === totalPages ? "#f8fafc" : "#ffffff",
                    color: currentPage === totalPages ? "#94a3b8" : "#1e293b",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: currentPage === totalPages ? "not-allowed" : "pointer"
                  }}
                >
                  {t("dir_next") || "Next"} <FaChevronRight style={{ fontSize: "10px" }} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
