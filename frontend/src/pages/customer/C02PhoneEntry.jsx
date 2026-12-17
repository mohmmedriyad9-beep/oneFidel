import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import logoFull from '../../assets/onefidel-logo-full.png';
import LegalModal from '../../components/common/LegalModal';
import './c02PhoneEntry.css';

/**
 * C02 — Customer Phone Number Entry / Welcome Login
 * Pixel-perfect match to the official OneFidel mobile interface design mockup.
 *
 * Routes: /register, /login, /auth/phone
 */
function C02PhoneEntry() {
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect target after auth if provided in search params
  const searchParams = new URLSearchParams(location.search);
  const redirectUrl = searchParams.get('redirect') || '/';

  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [legalModal, setLegalModal] = useState({ isOpen: false, tab: 'terms' });

  // Format Moroccan phone number: e.g., "6 12 34 56 78" or "7 12 34 56 78"
  const handlePhoneChange = (e) => {
    let raw = e.target.value.replace(/\D/g, ''); // strip non-digits

    // If user starts typing with leading '0' (e.g., 06... or 07...), remove the 0 since +212 is prefix
    if (raw.startsWith('0')) {
      raw = raw.substring(1);
    }

    // Limit to 9 digits (standard Moroccan mobile number length without 0)
    if (raw.length > 9) {
      raw = raw.substring(0, 9);
    }

    // Format with spaces: e.g. "6 12 34 56 78"
    let formatted = '';
    if (raw.length > 0) {
      formatted += raw.charAt(0);
    }
    if (raw.length > 1) {
      formatted += ' ' + raw.substring(1, 3);
    }
    if (raw.length > 3) {
      formatted += ' ' + raw.substring(3, 5);
    }
    if (raw.length > 5) {
      formatted += ' ' + raw.substring(5, 7);
    }
    if (raw.length > 7) {
      formatted += ' ' + raw.substring(7, 9);
    }

    setPhone(formatted);
    if (error) setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const rawDigits = phone.replace(/\s+/g, '');

    // Validation for Moroccan mobile phone (9 digits, starting with 6 or 7)
    if (rawDigits.length < 9 || (!rawDigits.startsWith('6') && !rawDigits.startsWith('7'))) {
      setError('Veuillez entrer un numéro de mobile valide (commençant par 06 ou 07).');
      return;
    }

    setLoading(true);

    // Prepare full international number: +212 + 9 digits
    const fullPhoneNumber = `+212${rawDigits}`;

    // Store in sessionStorage for subsequent OTP verification (C03)
    sessionStorage.setItem('of_pending_phone', fullPhoneNumber);

    // Simulate short transition / forward to OTP verification (C03) or redirect
    setTimeout(() => {
      setLoading(false);
      navigate(`/auth/verify-otp?redirect=${encodeURIComponent(redirectUrl)}`);
    }, 450);
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="c02-screen">
      <div className="c02-card">
        {/* Top Bar with Back Arrow */}
        <div className="c02-top-bar">
          <button
            type="button"
            className="c02-back-btn"
            onClick={handleBack}
            aria-label="Retour"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>

        {/* Brand Logo */}
        <div className="c02-logo-container">
          <img src={logoFull} alt="OneFidel" className="c02-brand-logo" />
        </div>

        {/* Hero Title & Subtitle */}
        <div className="c02-content-group">
          <h1 className="c02-title">
            Bienvenue sur<br />
            OneFidel <span className="c02-wave" role="img" aria-label="Waving hand">👋</span>
          </h1>

          <p className="c02-subtitle">
            Entrez votre numéro de téléphone<br />
            pour continuer.
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="c02-form" noValidate>
            <div className={`c02-input-wrapper ${error ? 'c02-input-error' : ''}`}>
              {/* Moroccan Flag Badge */}
              <div className="c02-flag-wrapper" aria-hidden="true">
                <svg
                  width="26"
                  height="18"
                  viewBox="0 0 26 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="c02-flag-svg"
                >
                  <rect width="26" height="18" rx="3" fill="#C1272D" />
                  {/* Moroccan 5-pointed star pentagram */}
                  <path
                    d="M13 3.5 L15.6 11.5 L9.2 6.8 L16.8 6.8 L10.4 11.5 Z"
                    stroke="#006233"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
              </div>

              {/* Dial code */}
              <span className="c02-country-code">+212</span>

              {/* Phone Input */}
              <input
                id="phone-input"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                className="c02-phone-input"
                placeholder="6 12 34 56 78"
                value={phone}
                onChange={handlePhoneChange}
                disabled={loading}
              />
            </div>

            {error && <div className="c02-error-msg">{error}</div>}

            {/* Submit Action */}
            <button
              type="submit"
              className="c02-btn-continuer"
              disabled={loading || phone.replace(/\s+/g, '').length < 4}
            >
              {loading ? 'Chargement…' : 'Continuer'}
            </button>
          </form>
        </div>

        {/* Legal Footer */}
        <div className="c02-footer">
          <p className="c02-terms-text">
            En continuant, vous acceptez nos<br />
            <button
              type="button"
              className="c02-terms-link"
              onClick={() => setLegalModal({ isOpen: true, tab: 'terms' })}
            >
              Conditions d'utilisation
            </button>{' '}
            et notre{' '}
            <button
              type="button"
              className="c02-terms-link"
              onClick={() => setLegalModal({ isOpen: true, tab: 'privacy' })}
            >
              Politique de confidentialité
            </button>.
          </p>
        </div>
      </div>

      {/* Bottom Sheet Modal for Terms & Privacy */}
      <LegalModal
        isOpen={legalModal.isOpen}
        initialTab={legalModal.tab}
        onClose={() => setLegalModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

export default C02PhoneEntry;
