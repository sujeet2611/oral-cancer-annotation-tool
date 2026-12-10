import React from 'react';
import '../assets/styles/Howitworks.css';
import oralcancer from '../assets/images/oralcancer.png';
import oralcancer_hinidi from '../assets/images/oralcancer_hinidi.png';
import { useTranslation } from 'react-i18next';
import { FaUserPlus, FaCamera, FaBrain, FaFilePdf } from 'react-icons/fa';

const Howitworks = () => {
  const { t, i18n } = useTranslation();

  const howImage = i18n.language === 'hi' ? oralcancer_hinidi : oralcancer;

  const steps = [
    {
      num: '1',
      icon: <FaUserPlus />,
      title: t('step1_title'),
      desc: t('step1_desc'),
    },
    {
      num: '2',
      icon: <FaCamera />,
      title: t('step2_title'),
      desc: t('step2_desc'),
    },
    {
      num: '3',
      icon: <FaBrain />,
      title: t('step3_title'),
      desc: t('step3_desc'),
    },
    {
      num: '4',
      icon: <FaFilePdf />,
      title: t('step4_title'),
      desc: t('step4_desc'),
    },
  ];

  return (
    <section id="how-it-works" className="ux4g-how-section">
      <div className="ux4g-container">
        {/* Section Header */}
        <div className="ux4g-section-header text-center">
          <span className="ux4g-badge ux4g-badge-saffron">{t('how_badge')}</span>
          <h2 className="ux4g-section-title">{t('how_it_works_top')}</h2>
          <p className="ux4g-section-subtitle">
            {t('how_it_works_content')}
          </p>
        </div>

        {/* 4-Step Process Stepper Cards */}
        <div className="ux4g-stepper">
          {steps.map((s, idx) => (
            <div key={idx} className="ux4g-step-card">
              <div className="step-card-top">
                <div className="ux4g-step-number">{s.num}</div>
                <div className="step-icon-badge">{s.icon}</div>
              </div>
              <h3 className="ux4g-step-title">{s.title}</h3>
              <p className="ux4g-step-desc">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* Visual Callout */}
        <div className="how-visual-banner">
          <div className="visual-banner-content">
            <h3>{t('banner_title')}</h3>
            <p>
              {t('banner_desc')}
            </p>
          </div>
          <div className="visual-banner-image">
            <img src={howImage} alt="Oral cancer lesion identification interface preview" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Howitworks;