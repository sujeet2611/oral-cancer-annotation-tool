import React from 'react';
import '../assets/styles/Ribbon.css';
import { useTranslation } from 'react-i18next';
import { FaBullhorn, FaCheckCircle } from 'react-icons/fa';

const Ribbon = () => {
  const { t } = useTranslation();

  return (
    <div className="ux4g-announcement-ribbon" role="region" aria-label="National Announcement">
      <div className="ux4g-container ribbon-inner">
        <div className="ribbon-badge">
          <FaBullhorn aria-hidden="true" />
          <span>{t('ribbon_badge')}</span>
        </div>
        <p className="ribbon-text">
          {t('ribbon')}
        </p>
        <div className="ribbon-tag">
          <FaCheckCircle aria-hidden="true" />
          <span>{t('ribbon_tag')}</span>
        </div>
      </div>
    </div>
  );
};

export default Ribbon;