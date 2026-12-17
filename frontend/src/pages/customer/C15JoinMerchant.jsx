import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import merchantService from '../../services/merchantService';
import logoFull from '../../assets/onefidel-logo-full.png';
import logoIcon from '../../assets/onefidel-icon.png';
import { getCategoryPreset } from '../../utils/categoryPresets';
import './c15JoinMerchant.css';

/**
 * C15 — Customer Join Merchant Interface
 * Pixel-perfect match to the official OneFidel mobile design mockup.
 *
 * Route: /join/:token
 */
function C15JoinMerchant() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [merchant, setMerchant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const data = await merchantService.getJoinData(token);
        if (!cancelled) {
          setMerchant(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError('NOT_FOUND');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // --- Handlers ---

  const handleJoin = () => {
    if (merchant?.isAuthenticated) {
      navigate(`/join/${token}/confirm`);
    } else {
      navigate(`/login?redirect=/join/${token}/confirm`);
    }
  };

  const handleViewCard = () => {
    navigate(`/cards/${merchant?.id || 'm-cafe-atlas'}`);
  };

  const handleReturnHome = () => {
    navigate('/');
  };

  // --- Loading State ---
  if (loading) {
    return (
      <div className="c15-screen">
        <div className="c15-card c15-card-center">
          <div className="c15-loading-box">
            <div className="c15-spinner" />
            <p className="c15-loading-text">Chargement du programme…</p>
          </div>
        </div>
      </div>
    );
  }

  // --- State 4: Invalid Token ---
  if (error === 'NOT_FOUND') {
    return (
      <div className="c15-screen">
        <div className="c15-card">
          <header className="c15-header">
            <Link to="/" className="c15-brand-link" aria-label="OneFidel Accueil">
              <img src={logoFull} alt="OneFidel" className="c15-brand-logo" />
            </Link>
          </header>

          <div className="c15-error-section">
            <div className="c15-error-icon-wrapper">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <h1 className="c15-error-title">Programme introuvable</h1>
            <p className="c15-error-description">
              Le lien utilisé n'est plus disponible ou ce programme de fidélité n'existe plus.
            </p>
            <button
              type="button"
              className="c15-btn c15-btn-primary"
              onClick={handleReturnHome}
            >
              Retour à OneFidel
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isPaused = merchant?.program?.status === 'paused';
  const isAlreadyMember = merchant?.isMember === true;
  const stampsRequired = merchant?.program?.stampsRequired || 8;
  const activeStampsCount = isAlreadyMember 
    ? (merchant?.currentStamps || 3)
    : (merchant?.currentStamps || 0);

  // Automatically load the curated category preset (Cafe, Restaurant, Barber)
  const preset = getCategoryPreset(merchant?.category);

  return (
    <div className="c15-screen">
      <div className="c15-card">
        {/* 1. Header with Left-Aligned Logo */}
        <header className="c15-header">
          <Link to="/" className="c15-brand-link" aria-label="OneFidel Accueil">
            <img src={logoFull} alt="OneFidel" className="c15-brand-logo" />
          </Link>
        </header>

        <main className="c15-main-content">
          {/* 2. Merchant Card */}
          <section className="c15-merchant-card" aria-label="Informations du commerce">
            <div className="c15-merchant-top-row">
              {/* Category-Curated Vector Logo Badge (White background, no text) */}
              <div className="c15-merchant-badge-logo" aria-hidden="true">
                {preset.renderLogo()}
              </div>

              {/* Merchant Details */}
              <div className="c15-merchant-info-block">
                <h1 className="c15-merchant-title">{merchant?.name || 'Café Atlas'}</h1>
                <div className="c15-merchant-meta-item">
                  {preset.categoryIcon}
                  <span>{merchant?.category || preset.defaultCategoryLabel}</span>
                </div>
                <div className="c15-merchant-meta-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{merchant?.location ? merchant.location.split(',')[0] : 'Agadir'}</span>
                </div>
              </div>
            </div>

            {/* Blue-Purple Notice Banner */}
            <div className="c15-merchant-notice-banner">
              <div className="c15-notice-star-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#4E37FE">
                  <path d="M12 2l2.9 6.2 6.8 1-5 4.8 1.2 6.8-5.9-3.3-5.9 3.3 1.2-6.8-5-4.8 6.8-1L12 2z" />
                </svg>
              </div>
              <p className="c15-notice-text">
                Rejoignez le programme et cumulez vos tampons !
              </p>
            </div>
          </section>

          {/* 3. Loyalty Program Card (Main Blue-Tinted Box) */}
          <section className="c15-loyalty-container" aria-label="Programme de fidélité">
            {/* Header with Purple Gift Badge */}
            <div className="c15-loyalty-header">
              <div className="c15-loyalty-header-badge" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 7.2C11 4.8 9 2.8 6.8 2.8 5 2.8 3.5 4.3 3.5 6.1c0 1.9 2.5 2.7 8.5 2.7M12 7.2C13 4.8 15 2.8 17.2 2.8c1.8 0 3.3 1.5 3.3 3.3 0 1.9-2.5 2.7-8.5 2.7"
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <rect x="2.5" y="8.8" width="8.5" height="3.4" rx="1" fill="#FFFFFF" />
                  <rect x="13" y="8.8" width="8.5" height="3.4" rx="1" fill="#FFFFFF" />
                  <path d="M3.5 13.2v6a2 2 0 0 0 2 2h5.5v-8H3.5z" fill="#FFFFFF" />
                  <path d="M13 13.2v8h5.5a2 2 0 0 0 2-2v-6H13z" fill="#FFFFFF" />
                </svg>
              </div>
              <h2 className="c15-loyalty-header-title">Programme de fidélité</h2>
            </div>

            {/* 2 White Metric Cards */}
            <div className="c15-loyalty-metrics-row">
              {/* Metric 1: Custom rule chosen by merchant (e.g. 50 DH, 30 DH, 1 visite) */}
              <div className="c15-metric-card">
                <div className="c15-metric-icon-circle">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4E37FE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <ellipse cx="12" cy="6" rx="8" ry="3" />
                    <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6" />
                    <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
                  </svg>
                </div>
                <div className="c15-metric-text-group">
                  <span className="c15-metric-value">{merchant?.program?.ruleValue || '50 DH'}</span>
                  <span className="c15-metric-sublabel">{merchant?.program?.ruleLabel || '= 1 tampon'}</span>
                </div>
              </div>

              {/* Metric 2: Custom stamps target chosen by merchant (e.g. 5, 6, 8, 10) */}
              <div className="c15-metric-card">
                <div className="c15-metric-icon-circle">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4E37FE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 12 20 22 4 22 4 12" />
                    <rect x="2" y="7" width="20" height="5" rx="1" />
                    <line x1="12" y1="22" x2="12" y2="7" />
                    <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                    <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                  </svg>
                </div>
                <div className="c15-metric-text-group">
                  <span className="c15-metric-value">{stampsRequired} tampons</span>
                  <span className="c15-metric-sublabel">→ {merchant?.program?.rewardText || '1 café offert'}</span>
                </div>
              </div>
            </div>

            {/* Horizontal Stamp Progression Track (Dynamically sized for 5, 6, 8, 10 stamps) */}
            <div className="c15-progression-track-wrapper">
              <div className="c15-track-line" aria-hidden="true" />
              <div className="c15-dots-row">
                {Array.from({ length: Math.max(3, stampsRequired - 1) }, (_, i) => i + 1).map((num) => {
                  const isActive = num <= activeStampsCount;
                  return (
                    <div
                      key={num}
                      className={`c15-progress-dot ${isActive ? 'active' : 'inactive'}`}
                      title={isActive ? `Tampon ${num} validé` : `Tampon ${num}`}
                    >
                      {isActive ? (
                        /* Sparkle Star Active (White 4-point star) */
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M12 2 C12 8 16 12 22 12 C16 12 12 16 12 22 C12 16 8 12 2 12 C8 12 12 8 12 2 Z"
                            fill="#FFFFFF"
                          />
                        </svg>
                      ) : (
                        /* Sparkle Star Inactive (Subtle Purple outline star) */
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M12 4 C12 9 15 12 20 12 C15 12 12 15 12 20 C12 15 9 12 4 12 C9 12 12 9 12 4 Z"
                            stroke="#A5B4FC"
                            strokeWidth="2"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Reward Card: Free product, Discount %, or Custom Gift */}
            <div className="c15-reward-preview-card">
              <div className="c15-reward-details">
                <div className="c15-reward-title-row">
                  <h3 className="c15-reward-name">{merchant?.program?.rewardText || 'Café offert'}</h3>
                  <span className={`c15-reward-badge-tag ${merchant?.program?.rewardType === 'DISCOUNT' ? 'tag-discount' : 'tag-free'}`}>
                    {merchant?.program?.rewardTag || (merchant?.program?.rewardType === 'DISCOUNT' ? 'RÉDUCTION' : 'OFFERT')}
                  </span>
                </div>
                <p className="c15-reward-rule">
                  Après avoir collecté {stampsRequired} tampons
                </p>
              </div>

              {/* Surprise Gift Box on the Right in Green */}
              <div
                className={`c15-reward-vector-disc ${merchant?.program?.rewardType === 'DISCOUNT' ? 'disc-discount' : 'disc-free'}`}
                aria-hidden="true"
              >
                {merchant?.program?.rewardType === 'DISCOUNT' ? (
                  <span className="c15-disc-symbol-percent">%</span>
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 7.2C11 4.8 9 2.8 6.8 2.8 5 2.8 3.5 4.3 3.5 6.1c0 1.9 2.5 2.7 8.5 2.7M12 7.2C13 4.8 15 2.8 17.2 2.8c1.8 0 3.3 1.5 3.3 3.3 0 1.9-2.5 2.7-8.5 2.7"
                      stroke="#00D084"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <rect x="2.5" y="8.8" width="8.5" height="3.4" rx="1" fill="#00D084" />
                    <rect x="13" y="8.8" width="8.5" height="3.4" rx="1" fill="#00D084" />
                    <path d="M3.5 13.2v6a2 2 0 0 0 2 2h5.5v-8H3.5z" fill="#00D084" />
                    <path d="M13 13.2v8h5.5a2 2 0 0 0 2-2v-6H13z" fill="#00D084" />
                  </svg>
                )}
              </div>
            </div>
          </section>

          {/* 4. Comment ça marche ? (Horizontal Steps) */}
          <section className="c15-steps-section" aria-label="Comment ça marche">
            <h2 className="c15-steps-title">Comment ça marche ?</h2>
            <div className="c15-steps-row">
              {/* Step 1 */}
              <div className="c15-step-col">
                <div className="c15-step-circle-badge">
                  <span className="c15-step-num">1</span>
                  <div className="c15-step-icon-inner">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4E37FE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                </div>
                <div className="c15-step-label">
                  <strong>Rejoignez</strong>
                  <span>le club</span>
                </div>
              </div>

              <div className="c15-step-arrow-divider">→</div>

              {/* Step 2 */}
              <div className="c15-step-col">
                <div className="c15-step-circle-badge">
                  <span className="c15-step-num">2</span>
                  <div className="c15-step-icon-inner">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4E37FE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                      <line x1="3" y1="6" x2="21" y2="6" />
                      <path d="M16 10a4 4 0 0 1-8 0" />
                    </svg>
                  </div>
                </div>
                <div className="c15-step-label">
                  <strong>Achetez</strong>
                  <span>sur place</span>
                </div>
              </div>

              <div className="c15-step-arrow-divider">→</div>

              {/* Step 3 */}
              <div className="c15-step-col">
                <div className="c15-step-circle-badge">
                  <span className="c15-step-num">3</span>
                  <div className="c15-step-icon-inner">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4E37FE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </div>
                </div>
                <div className="c15-step-label">
                  <strong>Cumulez</strong>
                  <span>les tampons</span>
                </div>
              </div>

              <div className="c15-step-arrow-divider">→</div>

              {/* Step 4 */}
              <div className="c15-step-col">
                <div className="c15-step-circle-badge">
                  <span className="c15-step-num">4</span>
                  <div className="c15-step-icon-inner">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4E37FE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 12 20 22 4 22 4 12" />
                      <rect x="2" y="7" width="20" height="5" rx="1" />
                      <line x1="12" y1="22" x2="12" y2="7" />
                      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                    </svg>
                  </div>
                </div>
                <div className="c15-step-label">
                  <strong>Gagnez</strong>
                  <span>des cadeaux</span>
                </div>
              </div>
            </div>
          </section>

          {/* 5. Main CTA Button */}
          <div className="c15-cta-wrapper">
            {isPaused ? (
              <div className="c15-paused-box">
                <p className="c15-paused-desc">Programme temporairement indisponible</p>
                <button
                  type="button"
                  className="c15-btn c15-btn-primary"
                  onClick={handleReturnHome}
                >
                  Retour à OneFidel
                </button>
              </div>
            ) : isAlreadyMember ? (
              <button
                type="button"
                className="c15-btn c15-btn-primary c15-btn-action"
                onClick={handleViewCard}
              >
                <span className="c15-btn-label">Voir ma carte</span>
                <span className="c15-arrow-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="c15-btn c15-btn-primary c15-btn-action"
                onClick={handleJoin}
              >
                <span className="c15-btn-label">Rejoindre le programme</span>
                <span className="c15-arrow-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </span>
              </button>
            )}
          </div>

          {/* 6. Footer (Programme gratuit & Propulsé par OneFidel) */}
          <footer className="c15-bottom-footer">
            <div className="c15-footer-left">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <span>Programme gratuit</span>
            </div>

            <div className="c15-footer-right">
              <span>Propulsé par</span>
              <img src={logoIcon} alt="OneFidel" className="c15-footer-logo" />
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default C15JoinMerchant;
