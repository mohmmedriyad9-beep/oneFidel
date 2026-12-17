import React, { useState, useEffect } from 'react';
import './legalModal.css';

/**
 * LegalModal Component — Bottom Sheet / Modal for:
 * 1. Conditions Générales d'Utilisation (Terms of Service)
 * 2. Politique de Confidentialité (Privacy Policy)
 */
export default function LegalModal({ isOpen, initialTab = 'terms', onClose }) {
  const [currentTab, setCurrentTab] = useState(initialTab);

  useEffect(() => {
    if (initialTab) {
      setCurrentTab(initialTab);
    }
  }, [initialTab, isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent background body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="of-legal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="of-legal-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle bar for mobile drag feeling */}
        <div className="of-legal-handle-bar" />

        {/* Modal Header */}
        <div className="of-legal-header">
          <div className="of-legal-tabs">
            <button
              type="button"
              className={`of-legal-tab-btn ${currentTab === 'terms' ? 'active' : ''}`}
              onClick={() => setCurrentTab('terms')}
            >
              Conditions d'utilisation
            </button>
            <button
              type="button"
              className={`of-legal-tab-btn ${currentTab === 'privacy' ? 'active' : ''}`}
              onClick={() => setCurrentTab('privacy')}
            >
              Confidentialité
            </button>
          </div>

          <button
            type="button"
            className="of-legal-close-btn"
            onClick={onClose}
            aria-label="Fermer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="of-legal-body">
          {currentTab === 'terms' ? (
            <div className="of-legal-content">
              <h2 className="of-legal-title">Conditions Générales d'Utilisation (CGU)</h2>
              <p className="of-legal-meta">Dernière mise à jour : 8 Septembre 2026</p>

              <div className="of-legal-section">
                <h3>1. Présentation de la Plateforme OneFidel</h3>
                <p>
                  <strong>OneFidel</strong> est une plateforme digitale marocaine de fidélisation client innovante destinée aux commerces de proximité (cafés, restaurants, boutiques, salons, etc.). Elle permet aux clients de cumuler des tampons numériques (Stamps) lors de leurs achats physiques grâce à des stands connectés (QR Code et technologie sans contact NFC) et de bénéficier de récompenses exclusives.
                </p>
              </div>

              <div className="of-legal-section">
                <h3>2. Accès au Service & Compte Client</h3>
                <p>
                  L'accès à OneFidel est gratuit pour les clients. L'identification s'effectue simplement via votre <strong>numéro de téléphone mobile</strong> (+212) sans mot de passe à mémoriser (authentification sécurisée par code temporaire OTP).
                </p>
                <p>
                  Vous vous engagez à fournir un numéro de téléphone vous appartenant légitimement. Votre compte et vos tampons sont strictement personnels et non transférables.
                </p>
              </div>

              <div className="of-legal-section">
                <h3>3. Collecte des Stamps & Récompenses</h3>
                <ul>
                  <li>Les tampons (Stamps) sont attribués lors de transactions réelles auprès des commerçants partenaires.</li>
                  <li>Chaque commerçant définit librement son programme de fidélité (ex: 1 stamp par tranche d'achat ou par visite).</li>
                  <li>Les récompenses (produits offerts, réductions) n'ont aucune valeur pécuniaire directe et ne peuvent en aucun cas être échangées contre des espèces monétaires.</li>
                  <li>Le commerçant partenaire demeure seul responsable de la délivrance de la récompense convenue dans son établissement.</li>
                </ul>
              </div>

              <div className="of-legal-section">
                <h3>4. Utilisation Acceptable & Lutte contre la Fraude</h3>
                <p>
                  Toute tentative de manipulation, d'utilisation de scripts automatisés, de scan abusif de QR codes en dehors du cadre d'un achat réel ou de contournement des mécanismes de sécurité entraînera l'annulation immédiate des stamps concernés et la suspension définitive du compte utilisateur.
                </p>
              </div>

              <div className="of-legal-section">
                <h3>5. Résiliation & Suppression de Compte</h3>
                <p>
                  Vous conservez la liberté de cesser d'utiliser le service à tout moment. Vous pouvez demander la suppression définitive de votre compte et de toutes vos données associées sur simple demande via notre support.
                </p>
              </div>
            </div>
          ) : (
            <div className="of-legal-content">
              <h2 className="of-legal-title">Politique de Confidentialité & Protection des Données</h2>
              <p className="of-legal-meta">Conforme à la Loi n° 09-08 (CNDP Maroc) • Dernière mise à jour : 8 Septembre 2026</p>

              <div className="of-legal-section">
                <h3>1. Engagement de Confidentialité</h3>
                <p>
                  La protection de votre vie privée est une priorité absolue pour <strong>OneFidel</strong>. Nous appliquons des principes stricts de minimisation des données : nous ne collectons que les informations strictement indispensables au fonctionnement de vos cartes de fidélité.
                </p>
              </div>

              <div className="of-legal-section">
                <h3>2. Données Personnelles Collectées</h3>
                <ul>
                  <li><strong>Numéro de téléphone mobile</strong> : Utilisé uniquement pour identifier de manière unique votre compte et vous adresser les codes de vérification (OTP).</li>
                  <li><strong>Historique de fidélité</strong> : Nombre de stamps cumulés, commerces partenaires visités et récompenses débloquées.</li>
                  <li><strong>Nom / Prénom (Optionnel)</strong> : Si vous choisissez de personnaliser votre profil.</li>
                </ul>
              </div>

              <div className="of-legal-section">
                <h3>3. Ce que nous ne faisons JAMAIS avec vos données</h3>
                <p>
                  🔒 <strong>Aucune vente de données</strong> : OneFidel ne vend, ne loue et ne commercialise JAMAIS vos numéros de téléphone ou vos informations personnelles à des tiers ou à des courtiers de données.
                </p>
                <p>
                  🚫 <strong>Zéro Spam publicitaire</strong> : Vous ne recevrez jamais de messages promotionnels non sollicités par SMS de notre part. Les SMS reçus se limitent strictement aux codes de sécurité de connexion.
                </p>
              </div>

              <div className="of-legal-section">
                <h3>4. Sécurité & Hébergement</h3>
                <p>
                  Toutes les communications entre votre appareil et nos serveurs sont protégées par chiffrement haute sécurité (SSL/TLS HTTPS). Les sessions sont sécurisées par jetons d'accès chiffrés.
                </p>
              </div>

              <div className="of-legal-section">
                <h3>5. Vos Droits (Loi 09-08)</h3>
                <p>
                  Conformément aux dispositions de la loi marocaine n° 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel, vous disposez d'un droit d'accès, de rectification et d'opposition sur vos données personnelles.
                </p>
                <p>
                  Pour exercer ces droits, contactez-nous à l'adresse : <a href="mailto:privacy@onefidel.com">privacy@onefidel.com</a>.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="of-legal-footer">
          <button type="button" className="of-legal-ack-btn" onClick={onClose}>
            J'ai compris
          </button>
        </div>
      </div>
    </div>
  );
}
