import React, { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "../i18n/i18n";
import icmrLogo from "../assets/images/icmr.png";
import CDAC from "../assets/images/CDAC.png";
import GMCH from "../assets/images/gmch_logo.png";
import { FaGlobe, FaAdjust, FaUserCircle, FaSignOutAlt, FaUser, FaUniversalAccess } from "react-icons/fa";
import { useAccessibility } from "../context/AccessibilityContext";
import { useAuth } from "../context/AuthContext";

const Header = () => {
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const userMenuRef = useRef(null);
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const {
    fontSize,
    increaseFontSize,
    decreaseFontSize,
    resetFontSize,
    toggleHighContrast,
    isNight,
    isScreenReaderActive,
    toggleScreenReader,
  } = useAccessibility();

  const { user, logout } = useAuth();
  const userName = user?.name || "Dr. Specialist";
  const userRole = user?.role || "Doctor";

  const handleLogout = () => {
    setUserDropdownOpen(false);
    logout();
    navigate("/", { replace: true });
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setLangDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLanguageChange = (lng) => {
    i18n.changeLanguage(lng);
    setLangDropdownOpen(false);
  };

  return (
    <header className="ux4g-app-header" role="banner">
      <div className="ux4g-app-header-inner">
        {/* Left Section: Branding */}
        <div className="app-header-left">
          <Link to="/dashboard" className="app-header-brand-link">
            <img src={icmrLogo} alt="ICMR" className="app-logo-icmr" />
            <div className="app-brand-title-wrap">
              <h2>Oral Cancer Screening &amp; Lesion Identification Solution</h2>
              <span className="app-brand-subtitle">
                ICMR • GMCH Chandigarh • C-DAC Mohali
              </span>
            </div>
          </Link>
        </div>

        {/* Right Section: Accessibility + Languages + User Profile */}
        <div className="app-header-right">
          {/* Screen Reader Voice Assistance */}
          <button
            type="button"
            className={`app-contrast-btn ${isScreenReaderActive ? "active" : ""}`}
            onClick={toggleScreenReader}
            title={i18n.language === "hi" ? "स्क्रीन रीडर आवाज सहायता" : "Toggle Screen Reader Voice Assistance"}
            aria-pressed={isScreenReaderActive}
            style={{ display: "flex", alignItems: "center", gap: "5px", padding: "4px 8px" }}
          >
            <FaUniversalAccess />
            <span style={{ fontSize: "0.72rem", fontWeight: 700 }}>
              {isScreenReaderActive ? (i18n.language === "hi" ? "रीडर ON" : "SR ON") : (i18n.language === "hi" ? "स्क्रीन रीडर" : "Screen Reader")}
            </span>
          </button>

          {/* Font Controls */}
          <div className="app-font-controls" aria-label="Font Resizing">
            <button
              type="button"
              className={`app-font-btn ${fontSize === "small" ? "active" : ""}`}
              onClick={decreaseFontSize}
              title="Decrease Font Size"
            >
              A-
            </button>
            <button
              type="button"
              className={`app-font-btn ${fontSize === "normal" ? "active" : ""}`}
              onClick={resetFontSize}
              title="Default Font Size"
            >
              A
            </button>
            <button
              type="button"
              className={`app-font-btn ${fontSize === "large" || fontSize === "xlarge" ? "active" : ""}`}
              onClick={increaseFontSize}
              title="Increase Font Size"
            >
              A+
            </button>
          </div>

          {/* Day / Night Theme Toggle */}
          <button
            type="button"
            className={`app-contrast-btn ${isNight ? "active" : ""}`}
            onClick={toggleHighContrast}
            title={isNight ? "Switch to Day theme" : "Switch to Night theme"}
            aria-pressed={isNight}
            style={{ display: "flex", alignItems: "center", gap: "5px", padding: "4px 8px" }}
          >
            <FaAdjust />
            <span style={{ fontSize: "0.72rem", fontWeight: 700 }}>{isNight ? "Night" : "Day"}</span>
          </button>

          {/* Language Selector */}
          <div className="app-lang-selector" ref={dropdownRef}>
            <button
              type="button"
              className="app-lang-btn"
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              aria-label="Select Language"
            >
              <FaGlobe />
              <span>{i18n.language === "hi" ? "हिन्दी" : "EN"}</span>
            </button>

            {langDropdownOpen && (
              <div className="app-lang-dropdown">
                <button
                  type="button"
                  onClick={() => handleLanguageChange("en")}
                  className={i18n.language === "en" ? "active" : ""}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange("hi")}
                  className={i18n.language === "hi" ? "active" : ""}
                >
                  हिन्दी (Hindi)
                </button>
              </div>
            )}
          </div>

          {/* Partner Logos */}
          <div className="app-header-partners">
            <img src={GMCH} alt="GMCH" className="partner-icon" title="GMCH Chandigarh" />
            <img src={CDAC} alt="CDAC" className="partner-icon" title="C-DAC Mohali" />
          </div>

          {/* User Profile Badge & Menu */}
          <div className="app-user-menu-wrapper" ref={userMenuRef}>
            <button
              type="button"
              className="app-user-btn"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              aria-label="User Account Menu"
            >
              <FaUserCircle className="user-icon" />
              <div className="user-text-info">
                <span className="user-name">{userName}</span>
                <span className="user-role-badge">{userRole}</span>
              </div>
            </button>

            {userDropdownOpen && (
              <div className="app-user-dropdown">
                <button type="button" onClick={() => { setUserDropdownOpen(false); navigate("/profile"); }}>
                  <FaUser /> <span>My Profile</span>
                </button>
                <button type="button" className="logout-option" onClick={handleLogout}>
                  <FaSignOutAlt /> <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tricolor Indicator Line */}
      <div className="ux4g-tricolor-strip" style={{ height: "3px" }} aria-hidden="true" />
    </header>
  );
};

export default Header;