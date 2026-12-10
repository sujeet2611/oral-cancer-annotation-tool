import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FaTachometerAlt,
  FaUpload,
  FaPills,
  FaUsers,
  FaUserPlus,
  FaUserMd,
  FaMicroscope,
  FaFileAlt,
  FaVial,
  FaPrescriptionBottleAlt,
  FaUserCog,
  FaSignOutAlt,
  FaChevronLeft,
  FaChevronRight,
  FaShieldAlt,
} from "react-icons/fa";
import { useTranslation } from "react-i18next";
import "../i18n/i18n";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(true);
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const userName = user?.name || "Dr. Specialist";
  const userRole = user?.role || "Doctor";

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  const menuItems = [
    { icon: <FaTachometerAlt />, label: t("dashboard") || "Dashboard", path: "/dashboard" },
    { icon: <FaUpload />, label: t("dataupload") || "Data Upload", path: "/data-upload" },
    { icon: <FaPills />, label: t("dataannotate") || "Data Annotation", path: "/data-annotation" },
    { icon: <FaUsers />, label: t("patients_directory") || "Patients Directory", path: "/patients" },
    { icon: <FaUserPlus />, label: t("patient_registration") || "OPD Registration", path: "/patient-registration" },
    { icon: <FaMicroscope />, label: t("oral_screening") || "Oral Screening", path: "/oral-screening" },
    { icon: <FaUserMd />, label: t("doctor") || "Doctor Consultation", path: "/doctor-consultation" },
    { icon: <FaFileAlt />, label: t("reports") || "Reports", path: "/reports" },
    { icon: <FaVial />, label: t("laboratory_test") || "Laboratory Tests", path: "/laboratory-tests" },
    { icon: <FaPrescriptionBottleAlt />, label: t("Prescription") || "Prescription", path: "/prescription" },
    { icon: <FaUserCog />, label: t("profile") || "User Profile", path: "/profile" },
  ];

  return (
    <aside className={`ux4g-sidebar ${isOpen ? "open" : "collapsed"}`}>
      {/* Sidebar Top Toggle Header */}
      <div className="sidebar-top-bar">
        {isOpen && (
          <div className="sidebar-brand-badge">
            <FaShieldAlt className="brand-shield" />
            <span>CLINICAL PORTAL</span>
          </div>
        )}
        <button
          type="button"
          className="sidebar-toggle-btn"
          onClick={toggleSidebar}
          aria-label={isOpen ? "Collapse Sidebar" : "Expand Sidebar"}
          title={isOpen ? "Collapse Menu" : "Expand Menu"}
        >
          {isOpen ? <FaChevronLeft /> : <FaChevronRight />}
        </button>
      </div>

      {/* User Info Capsule */}
      <div className={`sidebar-user-card ${isOpen ? "expanded" : "compact"}`}>
        <div className="user-avatar-circle">
          {userName.charAt(0).toUpperCase()}
        </div>
        {isOpen && (
          <div className="user-card-details">
            <h4 className="user-card-name" title={userName}>{userName}</h4>
            <span className="user-card-role">{userRole}</span>
          </div>
        )}
      </div>

      {/* Sidebar Navigation Links */}
      <nav className="sidebar-nav-container" aria-label="Portal Navigation">
        <ul className="sidebar-nav-list">
          {menuItems.map((item, index) => {
            const isActive = location.pathname === item.path;
            return (
              <li key={index} className="sidebar-nav-item">
                <Link
                  to={item.path}
                  className={`sidebar-nav-link ${isActive ? "active" : ""}`}
                  title={!isOpen ? item.label : ""}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {isOpen && <span className="nav-label">{item.label}</span>}
                  {isActive && <span className="active-pill" aria-hidden="true" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Sidebar Bottom Actions */}
      <div className="sidebar-bottom-actions">
        <button
          type="button"
          className="sidebar-logout-btn"
          onClick={handleLogout}
          title={!isOpen ? "Sign Out" : ""}
        >
          <FaSignOutAlt className="nav-icon" />
          {isOpen && <span>Sign Out</span>}
        </button>

        {isOpen && (
          <div className="sidebar-credits">
            <p>© {new Date().getFullYear()} ICMR / C-DAC</p>
				{/* <small>v2.4 (GIGW 3.0)</small> */}
          </div>
        )}
      </div>
    </aside>
  );
}