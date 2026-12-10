import React, { useState, useEffect } from 'react';
import '../assets/styles/LoginModal.css';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { FaUserLock, FaTimes, FaEnvelope, FaLock, FaUser, FaPhone, FaUserShield, FaCheckCircle } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const LoginModal = ({ show, onClose, isLogin, toggleMode }) => {
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    mobile: '',
    role: 'Doctor',
  });
  const [errors, setErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleEscape = (e) => e.key === 'Escape' && onClose();
    if (show) document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [show, onClose]);

  // Reset form when modal closes or mode toggles
  const handleToggleMode = () => {
    setErrors({});
    setSuccessMsg('');
    setFormData({
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      mobile: '',
      role: 'Doctor',
    });
    toggleMode();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'mobile') {
      // Allow only numeric digits and enforce max 10 digits
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setFormData((prev) => ({ ...prev, mobile: digitsOnly }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }

    // Clear field-specific error as user types
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (errors.login) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.login;
        return next;
      });
    }
    setSuccessMsg('');
  };

  const validate = () => {
    const err = {};
    const emailTrimmed = (formData.email || '').trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    // Email validation
    if (!emailTrimmed) {
      err.email = 'Email address is required.';
    } else if (!emailRegex.test(emailTrimmed)) {
      err.email = 'Please enter a valid email address (e.g. name@domain.com).';
    }

    // Password validation
    if (!formData.password) {
      err.password = 'Password is required.';
    } else if (formData.password.length < 6) {
      err.password = 'Password must be at least 6 characters long.';
    }

    // Registration specific validations
    if (!isLogin) {
      // Full Name validation
      const nameTrimmed = (formData.name || '').trim();
      const nameRegex = /^[a-zA-Z\s.'-]+$/;
      if (!nameTrimmed) {
        err.name = 'Full name is required.';
      } else if (nameTrimmed.length < 2) {
        err.name = 'Full name must be at least 2 characters.';
      } else if (!nameRegex.test(nameTrimmed)) {
        err.name = 'Full name should contain letters, spaces and dots only.';
      }

      // Mobile number validation
      const mobileDigits = (formData.mobile || '').replace(/\D/g, '');
      if (!mobileDigits) {
        err.mobile = 'Mobile number is required.';
      } else if (mobileDigits.length !== 10) {
        err.mobile = `Mobile number must be exactly 10 digits (currently ${mobileDigits.length}).`;
      } else if (!/^[6-9]\d{9}$/.test(mobileDigits)) {
        err.mobile = 'Mobile number must start with 6, 7, 8, or 9.';
      }

      // Role validation
      if (!formData.role) {
        err.role = 'Please select a designated role.';
      }

      // Confirm Password validation
      if (!formData.confirmPassword) {
        err.confirmPassword = 'Please confirm your password.';
      } else if (formData.password !== formData.confirmPassword) {
        err.confirmPassword = 'Passwords do not match.';
      }
    }

    return err;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});

    if (isLogin) {
      const result = await login(formData.email.trim(), formData.password);
      setSubmitting(false);
      if (result && result.success) {
        setSuccessMsg(t('messages.loginSuccess') || 'Authentication successful! Redirecting to Clinical Portal...');
        setTimeout(() => {
          onClose();
          navigate('/dashboard');
        }, 500);
      } else {
        setErrors({ login: (result && result.message) || 'Invalid email or password.' });
      }
    } else {
      const result = await register(
        formData.name.trim(),
        formData.email.trim(),
        formData.password,
        formData.mobile,
        formData.role
      );
      setSubmitting(false);
      if (result && result.success) {
        setSuccessMsg(t('messages.signupSuccess') || 'Registration successful! Redirecting to Clinical Portal...');
        setTimeout(() => {
          onClose();
          navigate('/dashboard');
        }, 500);
      } else {
        setErrors({ login: (result && result.message) || 'Registration failed. Please try again.' });
      }
    }
  };

  if (!show) return null;

  return (
    <div
      className="ux4g-modal-overlay"
      onClick={(e) => e.target.classList.contains('ux4g-modal-overlay') && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ux4g-modal-title"
    >
      <div className="ux4g-modal-card">
        {/* Modal Header */}
        <div className="ux4g-modal-header">
          <div className="ux4g-modal-title-group">
            <FaUserLock className="ux4g-modal-icon" aria-hidden="true" />
            <h2 id="ux4g-modal-title">
              {isLogin ? t('modal_title_login') : t('modal_title_register')}
            </h2>
          </div>
          <button
            type="button"
            className="ux4g-modal-close-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <FaTimes aria-hidden="true" />
          </button>
        </div>

        <div className="ux4g-tricolor-strip" style={{ height: '3px' }} aria-hidden="true" />

        {/* Modal Body */}
        <div className="ux4g-modal-body">
          {successMsg && (
            <div className="ux4g-alert ux4g-alert-success" role="status">
              <FaCheckCircle aria-hidden="true" style={{ marginTop: '2px' }} />
              <span>{successMsg}</span>
            </div>
          )}

          {errors.login && (
            <div className="ux4g-alert ux4g-alert-danger" role="alert">
              {errors.login}
            </div>
          )}

          <form className="ux4g-modal-form" onSubmit={handleSubmit} noValidate>
            {!isLogin && (
              <>
                {/* Full Name */}
                <div className="ux4g-form-group">
                  <label className="ux4g-label" htmlFor="modal-name">
                    {t('modal_name_label')} <span className="required">*</span>
                  </label>
                  <div className="ux4g-input-wrapper">
                    <FaUser className="input-icon" aria-hidden="true" />
                    <input
                      id="modal-name"
                      type="text"
                      name="name"
                      maxLength={60}
                      className={`ux4g-input with-icon ${errors.name ? 'is-invalid' : ''}`}
                      placeholder={t('modal_name_placeholder') || 'e.g. Dr. Rajesh Kumar'}
                      value={formData.name}
                      onChange={handleChange}
                      aria-invalid={!!errors.name}
                      required
                    />
                  </div>
                  {errors.name && <span className="ux4g-form-error">{errors.name}</span>}
                </div>

                {/* Mobile Number */}
                <div className="ux4g-form-group">
                  <label className="ux4g-label" htmlFor="modal-mobile">
                    {t('modal_mobile_label')} <span className="required">*</span>
                  </label>
                  <div className="ux4g-input-wrapper">
                    <FaPhone className="input-icon" aria-hidden="true" />
                    <input
                      id="modal-mobile"
                      type="tel"
                      name="mobile"
                      maxLength={10}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className={`ux4g-input with-icon ${errors.mobile ? 'is-invalid' : ''}`}
                      placeholder="10-digit mobile number (e.g. 9876543210)"
                      value={formData.mobile}
                      onChange={handleChange}
                      aria-invalid={!!errors.mobile}
                      required
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {errors.mobile ? (
                      <span className="ux4g-form-error">{errors.mobile}</span>
                    ) : (
                      <span className="ux4g-form-hint">Must be 10 digits starting with 6, 7, 8, or 9</span>
                    )}
                    <span className="char-counter">{formData.mobile.length}/10</span>
                  </div>
                </div>

                {/* Designated Role */}
                <div className="ux4g-form-group">
                  <label className="ux4g-label" htmlFor="modal-role">
                    {t('modal_role_label')} <span className="required">*</span>
                  </label>
                  <div className="ux4g-input-wrapper">
                    <FaUserShield className="input-icon" aria-hidden="true" />
                    <select
                      id="modal-role"
                      name="role"
                      className={`ux4g-select with-icon ${errors.role ? 'is-invalid' : ''}`}
                      value={formData.role}
                      onChange={handleChange}
                    >
                      <option value="Doctor">{t('role_doctor') || 'Medical Doctor / Oncologist'}</option>
                      <option value="Receptionist">{t('role_receptionist') || 'Hospital Reception / Intake'}</option>
                      <option value="Lab Technician">{t('role_lab') || 'Laboratory Specialist'}</option>
                      <option value="Admin">{t('role_admin') || 'Health Admin'}</option>
                    </select>
                  </div>
                  {errors.role && <span className="ux4g-form-error">{errors.role}</span>}
                </div>
              </>
            )}

            {/* Email Address */}
            <div className="ux4g-form-group">
              <label className="ux4g-label" htmlFor="modal-email">
                {t('modal_email_label')} <span className="required">*</span>
              </label>
              <div className="ux4g-input-wrapper">
                <FaEnvelope className="input-icon" aria-hidden="true" />
                <input
                  id="modal-email"
                  type="email"
                  name="email"
                  className={`ux4g-input with-icon ${errors.email ? 'is-invalid' : ''}`}
                  placeholder={t('modal_email_placeholder') || 'name@icmr.gov.in'}
                  value={formData.email}
                  onChange={handleChange}
                  aria-invalid={!!errors.email}
                  required
                />
              </div>
              {errors.email && <span className="ux4g-form-error">{errors.email}</span>}
            </div>

            {/* Password */}
            <div className="ux4g-form-group">
              <label className="ux4g-label" htmlFor="modal-password">
                {t('modal_password_label')} <span className="required">*</span>
              </label>
              <div className="ux4g-input-wrapper">
                <FaLock className="input-icon" aria-hidden="true" />
                <input
                  id="modal-password"
                  type="password"
                  name="password"
                  className={`ux4g-input with-icon ${errors.password ? 'is-invalid' : ''}`}
                  placeholder={t('modal_password_placeholder') || 'Enter password (min 6 characters)'}
                  value={formData.password}
                  onChange={handleChange}
                  aria-invalid={!!errors.password}
                  required
                />
              </div>
              {errors.password && <span className="ux4g-form-error">{errors.password}</span>}
            </div>

            {/* Confirm Password (Registration only) */}
            {!isLogin && (
              <div className="ux4g-form-group">
                <label className="ux4g-label" htmlFor="modal-confirm-password">
                  Confirm Password <span className="required">*</span>
                </label>
                <div className="ux4g-input-wrapper">
                  <FaLock className="input-icon" aria-hidden="true" />
                  <input
                    id="modal-confirm-password"
                    type="password"
                    name="confirmPassword"
                    className={`ux4g-input with-icon ${errors.confirmPassword ? 'is-invalid' : ''}`}
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    aria-invalid={!!errors.confirmPassword}
                    required
                  />
                </div>
                {errors.confirmPassword && <span className="ux4g-form-error">{errors.confirmPassword}</span>}
              </div>
            )}

            <button
              type="submit"
              className="ux4g-btn ux4g-btn-primary ux4g-btn-lg"
              style={{ width: '100%', marginTop: '0.75rem' }}
              disabled={submitting}
            >
              {submitting ? 'Authenticating...' : isLogin ? t('modal_btn_login') : t('modal_btn_register')}
            </button>
          </form>

          <div className="ux4g-modal-footer">
            <button
              type="button"
              onClick={handleToggleMode}
              className="ux4g-modal-toggle-link"
            >
              {isLogin ? t('modal_toggle_to_register') : t('modal_toggle_to_login')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginModal;
