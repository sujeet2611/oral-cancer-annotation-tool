import React from 'react';
import '../assets/styles/About.css';
import noseandthroat from '../assets/images/noseandthroat.png';
import noseandthroat_hindi from '../assets/images/noseandthroat_hindi.png';
import { useTranslation } from 'react-i18next';
import { FaNotesMedical, FaHospitalUser, FaBrain, FaCheckCircle } from 'react-icons/fa';

const About = () => {
  const { t, i18n } = useTranslation();

  const aboutImage = i18n.language === 'hi' ? noseandthroat_hindi : noseandthroat;

  return (
    <section id="about" className="ux4g-about-section">
      <div className="ux4g-container">
        {/* Section Header */}
        <div className="ux4g-section-header text-center">
          <span className="ux4g-badge ux4g-badge-primary">{t('about_badge')}</span>
          <h2 className="ux4g-section-title">{t('about_heading')}</h2>
          <p className="ux4g-section-subtitle">
            {t('about_subtitle')}
          </p>
        </div>

        {/* Two Column Grid */}
        <div className="about-grid">
          {/* Left Column: Image & Diagram */}
          <div className="about-media-col">
            <div className="about-image-card">
              <img
                src={aboutImage}
                alt="Diagram showing oral cavity screening zones and anatomical lesion identification"
                className="about-image"
              />
              <div className="about-image-caption">
                <strong>{t('about_img_caption_title')}</strong>
                <span>{t('about_img_caption_sub')}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Information & Key Capabilities */}
          <div className="about-text-col">
            <h3 className="about-text-heading">
              {t('about_why_matters')}
            </h3>
            <p className="about-lead-text">
              {t('about_content')}
            </p>

            {/* Feature Bullet Cards */}
            <div className="about-feature-list">
              <div className="about-feature-item">
                <div className="feature-icon-box bg-blue">
                  <FaBrain aria-hidden="true" />
                </div>
                <div>
                  <h4>{t('about_feature1_title')}</h4>
                  <p>{t('about_feature1_desc')}</p>
                </div>
              </div>

              <div className="about-feature-item">
                <div className="feature-icon-box bg-green">
                  <FaNotesMedical aria-hidden="true" />
                </div>
                <div>
                  <h4>{t('about_feature2_title')}</h4>
                  <p>{t('about_feature2_desc')}</p>
                </div>
              </div>

               {/*<div className="about-feature-item">
                <div className="feature-icon-box bg-saffron">
                  <FaHospitalUser aria-hidden="true" />
                </div>
               <div>
                   <h4>{t('about_feature3_title')}</h4> 
                  <p>{t('about_feature3_desc')}</p>
				  </div>
              </div>*/}
            </div>

            <div className="about-badges-row">
              <span className="partner-badge"><FaCheckCircle /> {t('partner_icmr')}</span>
              <span className="partner-badge"><FaCheckCircle /> {t('partner_gmch')}</span>
              <span className="partner-badge"><FaCheckCircle /> {t('partner_cdac')}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;