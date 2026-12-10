import React from 'react';
import '../assets/styles/Home.css';
import doctors from '../assets/images/doctors.jpg';
import { useTranslation } from 'react-i18next';
import { FaShieldAlt, FaMicroscope, FaCheckCircle, FaUserMd } from 'react-icons/fa';

const Home = () => {
  const { t } = useTranslation();

  return (
    <section id="home" className="ux4g-hero-section">
      <div className="ux4g-container">
        <div className="ux4g-hero-grid">
          {/* Left Column: Hero Content */}
          <div className="ux4g-hero-content">
            {/* Government Initiative Badge */}
            <div className="ux4g-hero-badge">
              <FaShieldAlt aria-hidden="true" />
              <span>{t('hero_badge')}</span>
            </div>

            <h1 className="ux4g-hero-title">
              {t('home_heading')}
            </h1>

            <p className="ux4g-hero-description">
              {t('home_content')}
            </p>

            {/* Key Clinical Metric Badges / Cards */}
            <div className="ux4g-metric-pills">
              <div className="metric-pill">
                <FaCheckCircle className="metric-icon" aria-hidden="true" />
                <span><strong>{t('metric_precision_num')}</strong> {t('metric_precision_text')}</span>
              </div>
              <div className="metric-pill">
                <FaMicroscope className="metric-icon" aria-hidden="true" />
                <span><strong>{t('metric_engine_num')}</strong> {t('metric_engine_text')}</span>
              </div>
              <div className="metric-pill">
                <FaUserMd className="metric-icon" aria-hidden="true" />
                <span><strong>{t('metric_validated_num')}</strong> {t('metric_validated_text')}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Visual */}
          <div className="ux4g-hero-media">
            <div className="hero-image-wrapper">
              <img
                src={doctors}
                alt="Medical specialists analyzing clinical oral screening images"
                className="hero-image"
              />
              <div className="hero-floating-card">
                <div className="floating-card-icon">🩺</div>
                <div className="floating-card-text">
                  <strong>{t('floating_card_title')}</strong>
                  <span>{t('floating_card_sub')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Home;