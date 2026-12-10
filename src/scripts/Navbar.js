import React, { useState, useEffect, useRef } from 'react';
import '../assets/styles/Navbar.css';
import ICMR from '../assets/images/icmr.png';
import CDAC from '../assets/images/CDAC.png';
import GMCH from '../assets/images/gmch_logo.png';
import { FaBars, FaTimes, FaUniversalAccess, FaAdjust, FaGlobe, FaUserLock, FaUserPlus } from 'react-icons/fa';
import LoginModal from '../scripts/LoginModal';
import { useTranslation } from 'react-i18next';
import { useAccessibility } from '../context/AccessibilityContext';

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  const { t, i18n } = useTranslation();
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

  const langRef = useRef(null);

  const scrollToSection = (id) => {
    const section = document.getElementById(id);
    if (!section) return;
    const navbarHeight = 135;
    window.scrollTo({
      top: section.offsetTop - navbarHeight,
      behavior: 'smooth',
    });
    setMenuOpen(false);
  };

  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll('section[id]');
      const scrollPosition = window.scrollY + 160;

      let currentSection = 'home';
      sections.forEach((section) => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.offsetHeight;
        if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
          currentSection = section.getAttribute('id');
        }
      });
      setActiveSection(currentSection);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close language dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (langRef.current && !langRef.current.contains(event.target)) {
        setLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const changeLang = (lng) => {
    i18n.changeLanguage(lng);
    setLangDropdownOpen(false);
  };

  return (
    <>
      <a href="#main-content" className="ux4g-skip-link">
        {i18n.language === 'hi' ? 'मुख्य विषय-वस्तु पर जाएं' : 'Skip to Main Content'}
      </a>

      <header className="ux4g-header-wrapper" role="banner">
        {/* ── 1. TOP ACCESSIBILITY BAR ── */}
        <div className="ux4g-top-access-bar">
          <div className="ux4g-access-container">
            {/* Left: Gov of India Identity */}
            <div className="ux4g-gov-identity">
              <span className="gov-emblem-text">
                <strong>{i18n.language === 'hi' ? 'भारत सरकार' : 'भारत सरकार | Government of India'}</strong>
              </span>
              <span className="gov-ministry-text">
                {i18n.language === 'hi' ? 'इलेक्ट्रॉनिक्स और सूचना प्रौद्योगिकी मंत्रालय' : 'Ministry of Electronics & Information Technology'}
              </span>
            </div>

            {/* Right: Accessibility Controls */}
            <div className="ux4g-access-tools">
              {/* Screen Reader Voice Assistance */}
              <button
                type="button"
                className={`access-tool-btn skip-tool ${isScreenReaderActive ? 'active' : ''}`}
                onClick={toggleScreenReader}
                title={i18n.language === 'hi' ? 'स्क्रीन रीडर आवाज सहायता' : 'Toggle Screen Reader Voice Assistance'}
                aria-pressed={isScreenReaderActive}
              >
                <FaUniversalAccess aria-hidden="true" />
                <span>
                  {isScreenReaderActive
                    ? (i18n.language === 'hi' ? 'स्क्रीन रीडर सक्रिय' : 'Screen Reader ON')
                    : (i18n.language === 'hi' ? 'स्क्रीन रीडर' : 'Screen Reader')}
                </span>
              </button>

              {/* Font Size Controls */}
              <div className="font-size-controls" aria-label="Font Size Controls">
                <button
                  type="button"
                  onClick={decreaseFontSize}
                  className={`font-btn ${fontSize === 'small' ? 'active' : ''}`}
                  title="Decrease Text Size"
                  aria-label="Decrease Font Size"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={resetFontSize}
                  className={`font-btn ${fontSize === 'normal' ? 'active' : ''}`}
                  title="Normal Text Size"
                  aria-label="Default Font Size"
                >
                  A
                </button>
                <button
                  type="button"
                  onClick={increaseFontSize}
                  className={`font-btn ${fontSize === 'large' || fontSize === 'xlarge' ? 'active' : ''}`}
                  title="Increase Text Size"
                  aria-label="Increase Font Size"
                >
                  A+
                </button>
              </div>

              {/* ─── DAY / NIGHT THEME TOGGLE ─── */}
              <button
                type="button"
                className={`access-tool-btn contrast-tool ${isNight ? 'active' : ''}`}
                onClick={toggleHighContrast}
                title={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
                aria-pressed={isNight}
              >
                <FaAdjust aria-hidden="true" />
                <span>{isNight ? 'Night' : 'Day'}</span>
              </button>

              {/* Language Switcher */}
              <div className="ux4g-lang-selector" ref={langRef}>
                <button
                  type="button"
                  className="lang-select-btn"
                  onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                  aria-expanded={langDropdownOpen}
                  aria-label="Select Language"
                >
                  <FaGlobe aria-hidden="true" />
                  <span>{i18n.language === 'hi' ? 'हिन्दी' : 'English'}</span>
                  <span className="dropdown-arrow">▼</span>
                </button>

                {langDropdownOpen && (
                  <div className="ux4g-lang-menu" role="menu">
                    <button
                      type="button"
                      className={`lang-option ${i18n.language === 'en' ? 'selected' : ''}`}
                      onClick={() => changeLang('en')}
                      role="menuitem"
                    >
                      English
                    </button>
                    <button
                      type="button"
                      className={`lang-option ${i18n.language === 'hi' ? 'selected' : ''}`}
                      onClick={() => changeLang('hi')}
                      role="menuitem"
                    >
                      हिन्दी (Hindi)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── 2. INSTITUTIONAL BRANDING HEADER ── */}
        <div className="ux4g-brand-bar">
          <div className="ux4g-brand-container">
            {/* Left: ICMR & Title */}
            <div className="brand-left">
              <img src={ICMR} alt="Indian Council of Medical Research Logo" className="logo-icmr" />
              <div className="brand-divider" aria-hidden="true" />
              <div className="brand-text-block">
                <h1 className="portal-title">{t('site_title')}</h1>
                <p className="portal-subtitle">
                  {t('portal_subtitle')}
                </p>
              </div>
            </div>

            {/* Right: Partner Logos (GMCH & C-DAC) */}
            <div className="brand-right">
              <div className="partner-logo-item">
                <img src={GMCH} alt="Government Medical College and Hospital Logo" className="logo-partner" />
              </div>
              <div className="brand-divider small-divider" aria-hidden="true" />
              <div className="partner-logo-item">
                <img src={CDAC} alt="Centre for Development of Advanced Computing Logo" className="logo-partner" />
              </div>
            </div>
          </div>
        </div>

        {/* ── 3. TRICOLOR ACCENT BAND ── */}
        <div className="ux4g-tricolor-strip" aria-hidden="true" />

        {/* ── 4. MAIN UX4G NAVIGATION BAR ── */}
        <nav className="ux4g-navbar-main" role="navigation" aria-label="Main Navigation">
          <div className="ux4g-nav-container">
            {/* Nav Menu Links */}
            <div className={`ux4g-nav-menu ${menuOpen ? 'is-open' : ''}`}>
              <button
                type="button"
                className={`ux4g-nav-link ${activeSection === 'home' ? 'active' : ''}`}
                onClick={() => scrollToSection('home')}
              >
                {t('home')}
              </button>
              <button
                type="button"
                className={`ux4g-nav-link ${activeSection === 'about' ? 'active' : ''}`}
                onClick={() => scrollToSection('about')}
              >
                {t('about')}
              </button>
              <button
                type="button"
                className={`ux4g-nav-link ${activeSection === 'how-it-works' ? 'active' : ''}`}
                onClick={() => scrollToSection('how-it-works')}
              >
                {t('how_it_works')}
              </button>
              <button
                type="button"
                className={`ux4g-nav-link ${activeSection === 'contact' ? 'active' : ''}`}
                onClick={() => scrollToSection('contact')}
              >
                {t('Contact')}
              </button>
            </div>

            {/* Right Action Buttons */}
            <div className="ux4g-nav-actions">
              <button
                type="button"
                className="ux4g-btn ux4g-btn-sm nav-login-btn"
                onClick={() => {
                  setShowModal(true);
                  setIsLogin(true);
                }}
              >
                <FaUserLock aria-hidden="true" />
                <span>{t('login')}</span>
              </button>

              <button
                type="button"
                className="ux4g-btn ux4g-btn-sm nav-register-btn"
                onClick={() => {
                  setShowModal(true);
                  setIsLogin(false);
                }}
              >
                <FaUserPlus aria-hidden="true" />
                <span>{t('register')}</span>
              </button>

              {/* Mobile Hamburger Toggle */}
              <button
                type="button"
                className="ux4g-mobile-toggle"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label={menuOpen ? 'Close Menu' : 'Open Menu'}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <FaTimes /> : <FaBars />}
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Login & Registration Modal Dialog */}
      <LoginModal
        show={showModal}
        onClose={() => setShowModal(false)}
        isLogin={isLogin}
        toggleMode={() => setIsLogin(!isLogin)}
      />
    </>
  );
};

export default Navbar;