import React from 'react';
import { useNavigate } from 'react-router-dom';
import logoFull from '../../assets/onefidel-logo-full.png';
import './c01Welcome.css';

/**
 * C01 — Customer Welcome / Entry Page
 * Pixel-perfect implementation matching the approved design mockup.
 */
function C01Welcome() {
  const navigate = useNavigate();

  const handleStart = () => {
    navigate('/register');
  };

  const handleLogin = () => {
    navigate('/login');
  };

  return (
    <div className="c01-screen">
      <div className="c01-card">
        {/* Top Logo */}
        <div className="c01-logo-container">
          <img src={logoFull} alt="OneFidel" className="c01-brand-logo" />
        </div>

        {/* Headings */}
        <div className="c01-hero-text">
          <h1 className="c01-main-title">
            Votre fidélité<br />
            récompensée.
          </h1>
          <p className="c01-description">
            Collectez des stamps et recevez des récompenses dans vos commerces préférés.
          </p>
        </div>

        {/* Center Illustration */}
        <div className="c01-gift-illustration" aria-hidden="true">
          <svg
            width="250"
            height="210"
            viewBox="0 0 250 210"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Top green dash */}
            <line x1="104" y1="36" x2="108" y2="20" stroke="#00D084" strokeWidth="5" strokeLinecap="round" />
            
            {/* Top left green dash */}
            <line x1="72" y1="52" x2="58" y2="42" stroke="#00D084" strokeWidth="5" strokeLinecap="round" />
            
            {/* Top right green dash */}
            <line x1="178" y1="50" x2="192" y2="40" stroke="#00D084" strokeWidth="5" strokeLinecap="round" />
            
            {/* Right green dash */}
            <line x1="184" y1="102" x2="198" y2="106" stroke="#00D084" strokeWidth="5" strokeLinecap="round" />
            
            {/* Bottom-left green dash */}
            <line x1="88" y1="168" x2="76" y2="178" stroke="#00D084" strokeWidth="5" strokeLinecap="round" />

            {/* Middle-left Purple 4-point sparkle star */}
            <path
              d="M92 82 C92 92 88 96 78 96 C88 96 92 100 92 110 C92 100 96 96 106 96 C96 96 92 92 92 82 Z"
              fill="#4E37FE"
            />

            {/* Lower-left Green 4-point sparkle star */}
            <path
              d="M62 108 C62 114 60 116 54 116 C60 116 62 118 62 124 C62 118 64 116 70 116 C64 116 62 114 62 108 Z"
              fill="#00D084"
            />

            {/* GIFT BOX GROUP - Tilted slightly */}
            <g transform="rotate(7 135 115)">
              {/* Box Base */}
              <rect
                x="104"
                y="92"
                width="70"
                height="70"
                rx="6"
                fill="#EEEEFF"
                stroke="#4E37FE"
                strokeWidth="5.5"
                strokeLinejoin="round"
              />

              {/* Vertical Ribbon on Box */}
              <line
                x1="139"
                y1="92"
                x2="139"
                y2="162"
                stroke="#4E37FE"
                strokeWidth="6"
                strokeLinecap="round"
              />

              {/* Box Lid */}
              <rect
                x="98"
                y="76"
                width="82"
                height="19"
                rx="5"
                fill="#EEEEFF"
                stroke="#4E37FE"
                strokeWidth="5.5"
                strokeLinejoin="round"
              />

              {/* Vertical Ribbon on Lid */}
              <line
                x1="139"
                y1="76"
                x2="139"
                y2="95"
                stroke="#4E37FE"
                strokeWidth="6"
              />

              {/* Bow Left Loop */}
              <path
                d="M139 76 C122 46 102 60 137 75"
                fill="none"
                stroke="#4E37FE"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Bow Right Loop */}
              <path
                d="M139 76 C156 46 176 60 141 75"
                fill="none"
                stroke="#4E37FE"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </div>

        {/* Bottom CTAs */}
        <div className="c01-actions-group">
          <button
            type="button"
            className="c01-btn-commencer"
            onClick={handleStart}
          >
            Commencer
          </button>
          <button
            type="button"
            className="c01-btn-connecter"
            onClick={handleLogin}
          >
            Se connecter
          </button>
        </div>
      </div>
    </div>
  );
}

export default C01Welcome;
