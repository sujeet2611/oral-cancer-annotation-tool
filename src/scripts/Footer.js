import React from 'react';
import '../assets/styles/Footer.css';
import { useTranslation } from 'react-i18next';
import { FaExternalLinkAlt, FaPhoneAlt, FaFax, FaEnvelope, FaMapMarkerAlt, FaPlane, FaTrain } from 'react-icons/fa';

const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="ux4g-footer" role="contentinfo">
      {/* Tricolor Accent Line */}
      <div className="ux4g-tricolor-strip" aria-hidden="true" />

      {/* Main Footer Links & Info Grid */}
      <div className="ux4g-container footer-main-content">
        <div className="footer-grid">
          {/* Column 1: Institutional & Project Summary */}
          <div className="footer-col about-col">
            <h3 className="footer-heading">{t('footer_title')}</h3>
            <p className="footer-desc">
              {t('footer_desc')}
            </p>
          </div>

          {/* Column 2: Useful National Portals */}
          <div className="footer-col links-col">
            <h3 className="footer-heading">{t('footer_heading_1')}</h3>
            <ul className="footer-link-list">
              <li>
                <a href="https://cdac.in" target="_blank" rel="noopener noreferrer">
                  <span>{t('link_cdac')}</span>
                  <FaExternalLinkAlt className="ext-icon" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://gmch.gov.in" target="_blank" rel="noopener noreferrer">
                  <span>{t('link_gmch')}</span>
                  <FaExternalLinkAlt className="ext-icon" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://icmr.gov.in" target="_blank" rel="noopener noreferrer">
                  <span>{t('link_icmr')}</span>
                  <FaExternalLinkAlt className="ext-icon" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://nhm.gov.in" target="_blank" rel="noopener noreferrer">
                  <span>{t('link1')}</span>
                  <FaExternalLinkAlt className="ext-icon" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://tmc.gov.in" target="_blank" rel="noopener noreferrer">
                  <span>{t('link4')}</span>
                  <FaExternalLinkAlt className="ext-icon" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://digitalindia.gov.in" target="_blank" rel="noopener noreferrer">
                  <span>{t('link_digital')}</span>
                  <FaExternalLinkAlt className="ext-icon" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact & Nodal Office (C-DAC Mohali) */}
          <div className="footer-col contact-col">
            <h3 className="footer-heading">{t('footer_heading2')}</h3>
            <div className="footer-contact-items">
              <div className="footer-contact-item">
                <FaMapMarkerAlt className="footer-icon" aria-hidden="true" />
                <span>{t('location')} — {t('address')}</span>
              </div>
              <div className="footer-contact-item">
                <FaPhoneAlt className="footer-icon" aria-hidden="true" />
                <span>{t('contacts')}</span>
              </div>
              <div className="footer-contact-item">
                <FaFax className="footer-icon" aria-hidden="true" />
                <span>{t('fax_info')}</span>
              </div>
              <div className="footer-contact-item">
                <FaEnvelope className="footer-icon" aria-hidden="true" />
                <span>enquiry-mohali@cdac.in</span>
              </div>
            </div>
          </div>

          {/* Column 4: How to Reach */}
          <div className="footer-col reach-col">
            <h3 className="footer-heading">{t('footer_heading3')}</h3>
            <div className="reach-item">
              <FaPlane className="footer-icon" aria-hidden="true" />
              <span>{t('by_air')}</span>
            </div>
            <div className="reach-item">
              <FaTrain className="footer-icon" aria-hidden="true" />
              <span>{t('by_rail')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* GIGW Policy & Compliance Strip */}
      <div className="footer-policy-strip">
        <div className="ux4g-container policy-container">
          <div className="policy-links">
            <a href="#home">{t('policy_web')}</a>
            <span className="sep" aria-hidden="true">|</span>
            <a href="#about">{t('policy_help')}</a>
            <span className="sep" aria-hidden="true">|</span>
            <a href="#contact">{t('policy_feedback')}</a>
            <span className="sep" aria-hidden="true">|</span>
            <a href="#home">{t('policy_terms')}</a>
            <span className="sep" aria-hidden="true">|</span>
            <a href="#home">{t('policy_access')}</a>
          </div>
          {/* <div className="compliance-tag">
            <span>WCAG 2.1 AA • GIGW 3.0 Certified</span>
          </div> */}
        </div>
      </div>

      {/* Copyright & Hosting Credits */}
      <div className="footer-bottom-strip">
        <div className="ux4g-container bottom-container">
          <p className="copyright-text">
            {t('footer_copyright')}
          </p>
          <p className="credit-text">
            {t('footer_credit')}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
