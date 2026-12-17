import React from 'react';

/**
 * Universal Vector Category Presets:
 * 1. CAFE (Café)
 * 2. RESTAURANT (Restaurant)
 * 3. BARBER (Hla9 / Coiffure)
 *
 * All icons have pure white backgrounds, clean OneFidel brand colors (#4E37FE, #00D084),
 * and NO hardcoded merchant text so they work universally for any business in that category.
 * No external photos required!
 */
export const CATEGORY_PRESETS = {
  cafe: {
    key: 'cafe',
    defaultCategoryLabel: 'Café & Restaurant',
    categoryIcon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
        <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
        <line x1="6" y1="1" x2="6" y2="4" />
        <line x1="10" y1="1" x2="10" y2="4" />
        <line x1="14" y1="1" x2="14" y2="4" />
      </svg>
    ),
    renderLogo: () => (
      <svg width="68" height="68" viewBox="0 0 68 68" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* White background circle with soft border */}
        <circle cx="34" cy="34" r="33" fill="#FFFFFF" stroke="#EEF2FF" strokeWidth="2" />
        <circle cx="34" cy="34" r="26" fill="#F8F9FE" />
        {/* Steam in Emerald Green #00D084 */}
        <path d="M29 19c-0.8 1.4-0.8 2.6 0 4M34 17c-0.8 1.6-0.8 3 0 4.6M39 19c-0.8 1.4-0.8 2.6 0 4" stroke="#00D084" strokeWidth="2.2" strokeLinecap="round" />
        {/* Coffee Cup in OneFidel Purple #4E37FE */}
        <path d="M24 28h17v6.5a8.5 8.5 0 0 1-17 0V28z" stroke="#4E37FE" strokeWidth="2.4" strokeLinejoin="round" fill="#FFFFFF" />
        {/* Handle */}
        <path d="M41 29.5h2.8a3 3 0 0 1 0 6H41" stroke="#4E37FE" strokeWidth="2.4" strokeLinecap="round" />
        {/* Saucer */}
        <line x1="21" y1="41" x2="45" y2="41" stroke="#4E37FE" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },

  restaurant: {
    key: 'restaurant',
    defaultCategoryLabel: 'Restaurant & Grill',
    categoryIcon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 2v20M2 12h8a4 4 0 0 0 4-4V2M14 12v10M6 2v6" />
      </svg>
    ),
    renderLogo: () => (
      <svg width="68" height="68" viewBox="0 0 68 68" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* White background circle with soft border */}
        <circle cx="34" cy="34" r="33" fill="#FFFFFF" stroke="#EEF2FF" strokeWidth="2" />
        <circle cx="34" cy="34" r="26" fill="#F8F9FE" />
        {/* Cloche knob in Emerald Green #00D084 */}
        <circle cx="34" cy="22" r="2.6" fill="#00D084" />
        {/* Cloche cover in OneFidel Purple #4E37FE */}
        <path d="M22 35a12 12 0 0 1 24 0H22z" stroke="#4E37FE" strokeWidth="2.4" fill="#FFFFFF" strokeLinejoin="round" />
        {/* Plate line */}
        <line x1="19" y1="39.5" x2="49" y2="39.5" stroke="#4E37FE" strokeWidth="2.4" strokeLinecap="round" />
        {/* Steam / sparkles below in Emerald Green */}
        <path d="M29 44c0 1 1 2 2 2M34 44c0 1.2 0 2.2 0 3M39 44c0 1-1 2-2 2" stroke="#00D084" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },

  barber: {
    key: 'barber',
    defaultCategoryLabel: 'Salon de coiffure & Barber',
    categoryIcon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="6" r="3" />
        <circle cx="6" cy="18" r="3" />
        <line x1="20" y1="4" x2="8.12" y2="15.88" />
        <line x1="14.47" y1="14.48" x2="20" y2="20" />
        <line x1="8.12" y1="8.12" x2="12" y2="12" />
      </svg>
    ),
    renderLogo: () => (
      <svg width="68" height="68" viewBox="0 0 68 68" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* White background circle with soft border */}
        <circle cx="34" cy="34" r="33" fill="#FFFFFF" stroke="#EEF2FF" strokeWidth="2" />
        <circle cx="34" cy="34" r="26" fill="#F8F9FE" />
        {/* Scissors loops in OneFidel Purple #4E37FE */}
        <circle cx="27" cy="43" r="4.2" stroke="#4E37FE" strokeWidth="2.4" fill="#FFFFFF" />
        <circle cx="41" cy="43" r="4.2" stroke="#4E37FE" strokeWidth="2.4" fill="#FFFFFF" />
        {/* Blades crossing */}
        <path d="M30 40L42 22M38 40L26 22" stroke="#4E37FE" strokeWidth="2.6" strokeLinecap="round" />
        {/* Pivot screw in Emerald Green #00D084 */}
        <circle cx="34" cy="31" r="2.4" fill="#00D084" />
        {/* Comb teeth accent on top in Emerald Green */}
        <path d="M25 18h18" stroke="#00D084" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
};

/**
 * Resolves category key from merchant data.
 * @param {string} category
 * @returns {Object} Preset configuration
 */
export function getCategoryPreset(category = 'cafe') {
  const norm = (category || '').toLowerCase();
  if (norm.includes('barber') || norm.includes('coiff') || norm.includes('hla9') || norm.includes('salon')) {
    return CATEGORY_PRESETS.barber;
  }
  if (norm.includes('resto') || norm.includes('grill') || norm.includes('burger') || norm.includes('snack') || norm.includes('food')) {
    return CATEGORY_PRESETS.restaurant;
  }
  return CATEGORY_PRESETS.cafe;
}
