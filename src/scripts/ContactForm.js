import React, { useState } from 'react';
import '../assets/styles/ContactForm.css';
import { useTranslation } from 'react-i18next';
import { FaPaperPlane, FaPhoneAlt, FaFax, FaEnvelope, FaMapMarkerAlt, FaCheckCircle, FaSpinner } from 'react-icons/fa';

const ContactForm = () => {
  const { t } = useTranslation();
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    mobile: '',
    email: '',
    message: '',
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'mobile') {
      // Allow only numbers and cap at 10 digits
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setFormData((prev) => ({ ...prev, mobile: digitsOnly }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }

    // Clear error for the field being edited
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (serverError) setServerError('');
  };

  const validate = () => {
    const err = {};
    const fNameTrimmed = (formData.firstName || '').trim();
    const lNameTrimmed = (formData.lastName || '').trim();
    const emailTrimmed = (formData.email || '').trim();
    const mobileDigits = (formData.mobile || '').replace(/\D/g, '');
    const nameRegex = /^[a-zA-Z\s.'-]+$/;
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    // First Name
    if (!fNameTrimmed) {
      err.firstName = 'First name is required.';
    } else if (fNameTrimmed.length < 2) {
      err.firstName = 'First name must be at least 2 characters.';
    } else if (!nameRegex.test(fNameTrimmed)) {
      err.firstName = 'First name should contain letters and spaces only.';
    }

    // Last Name
    if (!lNameTrimmed) {
      err.lastName = 'Last name is required.';
    } else if (!nameRegex.test(lNameTrimmed)) {
      err.lastName = 'Last name should contain letters and spaces only.';
    }

    // Mobile Number
    if (!mobileDigits) {
      err.mobile = 'Mobile number is required.';
    } else if (mobileDigits.length !== 10) {
      err.mobile = `Mobile number must be exactly 10 digits (currently ${mobileDigits.length}).`;
    } else if (!/^[6-9]\d{9}$/.test(mobileDigits)) {
      err.mobile = 'Mobile number must start with 6, 7, 8, or 9.';
    }

    // Email Address
    if (!emailTrimmed) {
      err.email = 'Institutional email is required.';
    } else if (!emailRegex.test(emailTrimmed)) {
      err.email = 'Please enter a valid email address (e.g. name@cdac.in).';
    }

    // Message (optional, but enforce max length)
    if (formData.message && formData.message.length > 500) {
      err.message = 'Message cannot exceed 500 characters.';
    }

    return err;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. Frontend validation
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setServerError('');
    setSubmitting(true);

    try {
      // 2. Send to backend
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        // Surface field-level errors returned by server, or a generic message
        if (data.errors) {
          setErrors(data.errors);
        } else {
          setServerError(data.message || 'Something went wrong. Please try again.');
        }
        return;
      }

      // 3. Success
      setSubmitted(true);
      setFormData({ firstName: '', lastName: '', mobile: '', email: '', message: '' });
      setTimeout(() => setSubmitted(false), 5000);
    } catch (err) {
      setServerError('Unable to reach the server. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="ux4g-contact-section">
      <div className="ux4g-container">
        {/* Section Header */}
        <div className="ux4g-section-header text-center">
          <span className="ux4g-badge ux4g-badge-primary">{t('contact_badge')}</span>
          <h2 className="ux4g-section-title">{t('contact_title')}</h2>
          <p className="ux4g-section-subtitle">
            {t('contact_subtitle')}
          </p>
        </div>

        <div className="contact-grid">
          {/* Contact Details Card */}
          <div className="contact-info-card">
            <h3>{t('nodal_sec')}</h3>
            <p>
              {t('nodal_desc')}
            </p>

            <div className="contact-points-list">
              <div className="contact-point-item">
                <div className="point-icon"><FaMapMarkerAlt /></div>
                <div>
                  <strong>{t('label_address')}</strong>
                  <p>{t('address_value')}</p>
                </div>
              </div>

              <div className="contact-point-item">
                <div className="point-icon"><FaPhoneAlt /></div>
                <div>
                  <strong>{t('label_helpline')}</strong>
                  <p>+91-172-2237052-55 / +91-172-6619000</p>
                </div>
              </div>

              <div className="contact-point-item">
                <div className="point-icon"><FaFax /></div>
                <div>
                  <strong>{t('label_fax')}</strong>
                  <p>+91-172-2237050 / +91-172-2237051</p>
                </div>
              </div>

              <div className="contact-point-item">
                <div className="point-icon"><FaEnvelope /></div>
                <div>
                  <strong>{t('label_email')}</strong>
                  <p>enquiry-mohali@cdac.in</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form Card */}
          <div className="contact-form-card">
            {submitted && (
              <div className="ux4g-alert ux4g-alert-success" role="status">
                <FaCheckCircle aria-hidden="true" style={{ marginTop: '2px' }} />
                <span>{t('submit_success')} Your inquiry has been sent to our support team.</span>
              </div>
            )}

            {serverError && (
              <div className="ux4g-alert ux4g-alert-error" role="alert" style={{ marginBottom: '1rem' }}>
                <span>⚠ {serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-row-two">
                <div className="ux4g-form-group">
                  <label className="ux4g-label" htmlFor="contact-fname">
                    {t('form_firstname')}
                  </label>
                  <input
                    id="contact-fname"
                    type="text"
                    name="firstName"
                    maxLength={50}
                    className={`ux4g-input ${errors.firstName ? 'is-invalid' : ''}`}
                    placeholder="e.g. Rajesh"
                    value={formData.firstName}
                    onChange={handleChange}
                    aria-invalid={!!errors.firstName}
                    disabled={submitting}
                    required
                  />
                  {errors.firstName && <span className="ux4g-form-error">{errors.firstName}</span>}
                </div>

                <div className="ux4g-form-group">
                  <label className="ux4g-label" htmlFor="contact-lname">
                    {t('form_lastname')}
                  </label>
                  <input
                    id="contact-lname"
                    type="text"
                    name="lastName"
                    maxLength={50}
                    className={`ux4g-input ${errors.lastName ? 'is-invalid' : ''}`}
                    placeholder="e.g. Kumar"
                    value={formData.lastName}
                    onChange={handleChange}
                    aria-invalid={!!errors.lastName}
                    disabled={submitting}
                    required
                  />
                  {errors.lastName && <span className="ux4g-form-error">{errors.lastName}</span>}
                </div>
              </div>

              <div className="form-row-two">
                <div className="ux4g-form-group">
                  <label className="ux4g-label" htmlFor="contact-mobile">
                    {t('form_mobile')}
                  </label>
                  <input
                    id="contact-mobile"
                    type="tel"
                    name="mobile"
                    maxLength={10}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    className={`ux4g-input ${errors.mobile ? 'is-invalid' : ''}`}
                    placeholder="10-digit mobile number"
                    value={formData.mobile}
                    onChange={handleChange}
                    aria-invalid={!!errors.mobile}
                    disabled={submitting}
                    required
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {errors.mobile ? (
                      <span className="ux4g-form-error">{errors.mobile}</span>
                    ) : (
                      <span className="ux4g-form-hint">Must be 10 digits starting with 6-9</span>
                    )}
                    <span className="char-counter">{formData.mobile.length}/10</span>
                  </div>
                </div>

                <div className="ux4g-form-group">
                  <label className="ux4g-label" htmlFor="contact-email">
                    {t('form_email')}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    className={`ux4g-input ${errors.email ? 'is-invalid' : ''}`}
                    placeholder="name@cdac.in"
                    value={formData.email}
                    onChange={handleChange}
                    aria-invalid={!!errors.email}
                    disabled={submitting}
                    required
                  />
                  {errors.email && <span className="ux4g-form-error">{errors.email}</span>}
                </div>
              </div>

              <div className="ux4g-form-group">
                <label className="ux4g-label" htmlFor="contact-msg">
                  {t('form_message')}
                </label>
                <textarea
                  id="contact-msg"
                  name="message"
                  className={`ux4g-textarea ${errors.message ? 'is-invalid' : ''}`}
                  rows="4"
                  maxLength={500}
                  placeholder={t('form_message')}
                  value={formData.message}
                  onChange={handleChange}
                  aria-invalid={!!errors.message}
                  disabled={submitting}
                />
                {errors.message && <span className="ux4g-form-error">{errors.message}</span>}
              </div>

              <button
                type="submit"
                className="ux4g-btn ux4g-btn-primary ux4g-btn-lg"
                style={{ width: '100%', marginTop: '0.5rem' }}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <FaSpinner aria-hidden="true" style={{ animation: 'spin 1s linear infinite' }} />
                    <span>Sending…</span>
                  </>
                ) : (
                  <>
                    <FaPaperPlane aria-hidden="true" />
                    <span>{t('form_button')}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactForm;