import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import logoFull from '../../assets/onefidel-logo-full.png';
import './legalPage.css';

/**
 * LegalPage — Standalone Terms of Service & Privacy Policy view
 * Accessible via /terms and /privacy
 */
export default function LegalPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Determine initial tab from pathname
  const isPrivacy = location.pathname.includes('privacy');
  const [currentTab, setCurrentTab] = useState(isPrivacy ? 'privacy' : 'terms');

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="of-legal-page">
      <div className="of-legal-page-card">
        {/* Top Header */}
        <div className="of-legal-page-top">
          <button
            type="button"
            className="of-legal-page-back-btn"
            onClick={handleBack}
            aria-label="Retour"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <Link to="/" className="of-legal-page-brand">
            <img src={logoFull} alt="OneFidel" className="of-legal-page-logo" />
          </Link>
          <div style={{ width: 36 }} />
        </div>

        {/* Tab switcher */}
        <div className="of-legal-page-tabs">
          <button
            type="button"
            className={`of-legal-page-tab ${currentTab === 'terms' ? 'active' : ''}`}
            onClick={() => setCurrentTab('terms')}
          >
            Conditions d'utilisation
          </button>
          <button
            type="button"
            className={`of-legal-page-tab ${currentTab === 'privacy' ? 'active' : ''}`}
            onClick={() => setCurrentTab('privacy')}
          >
            Politique de confidentialité
          </button>
        </div>

        {/* Content */}
        <div className="of-legal-page-content">
          {currentTab === 'terms' ? (
            <article>
              <h1 className="of-legal-page-heading">Conditions Générales d'Utilisation</h1>
              <p className="of-legal-page-meta">Dernière mise à jour : 8 Septembre 2026</p>

              <section className="of-legal-page-sec">
                <h2>1. Présentation de la Plateforme OneFidel</h2>
                <p>
                  <strong>OneFidel</strong> est une solution de fidélisation numérique marocaine innovante pour les commerces de proximité. Elle permet aux clients de cumuler des tampons (Stamps) lors de leurs achats physiques par simple scan QR ou technologie sans contact NFC posée sur le stand du commerçant, et d'obtenir des récompenses.
                </p>
              </section>

              <section className="of-legal-page-sec">
                <h2>2. Adhésion & Compte Client</h2>
                <p>
                  L'inscription et l'utilisation de OneFidel sont totalement gratuites pour les consommateurs. L'accès s'effectue au moyen de votre numéro de téléphone mobile marocain (+212) sans mot de passe requis (authentification instantanée par code OTP).
                </p>
                <p>
                  Votre compte et vos cartes de fidélité sont strictement personnels.
                </p>
              </section>

              <section className="of-legal-page-sec">
                <h2>3. Collecte de Stamps & Récompenses</h2>
                <p>
                  Les tampons sont accordés lors d'achats effectifs dans les établissements partenaires. Les récompenses promises par les commerçants ne peuvent donner lieu à aucun remboursement ou conversion en argent comptant.
                </p>
              </section>

              <section className="of-legal-page-sec">
                <h2>4. Utilisation Loyale</h2>
                <p>
                  Toute tentative d'utilisation d'outils automatisés, de faux scans ou de manipulation des transactions entraînera la clôture immédiate du compte et l'annulation des avantages cumulés.
                </p>
              </section>
            </article>
          ) : (
            <article>
              <h1 className="of-legal-page-heading">Politique de Confidentialité</h1>
              <p className="of-legal-page-meta">Conforme à la Loi n° 09-08 (CNDP Maroc) • Dernière mise à jour : 8 Septembre 2026</p>

              <section className="of-legal-page-sec">
                <h2>1. Protection de la Vie Privée</h2>
                <p>
                  OneFidel s'engage solennellement à préserver la stricte confidentialité des données des utilisateurs. Nous appliquons le principe de minimisation des données.
                </p>
              </section>

              <section className="of-legal-page-sec">
                <h2>2. Données Traitées</h2>
                <ul>
                  <li>Numéro de téléphone mobile (identification du compte et réception de l'OTP de connexion).</li>
                  <li>Solde de stamps et historique des transactions de fidélité.</li>
                  <li>Prénom / Nom (facultatif si renseigné par l'utilisateur).</li>
                </ul>
              </section>

              <section className="of-legal-page-sec">
                <h2>3. Zéro Vente & Zéro Spam</h2>
                <p>
                  Vos informations ne sont jamais revendues, louées ni cédées à des annonceurs ou tiers. Aucun SMS promotionnel intrusif n'est expédié aux clients.
                </p>
              </section>

              <section className="of-legal-page-sec">
                <h2>4. Vos Droits d'Accès et de Rectification</h2>
                <p>
                  Conformément à la Loi 09-08, vous pouvez à tout moment demander l'accès à vos données, leur mise à jour ou la suppression définitive de votre compte par courriel à <a href="mailto:privacy@onefidel.com">privacy@onefidel.com</a>.
                </p>
              </section>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
