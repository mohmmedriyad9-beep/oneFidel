import api from './api';

/**
 * Mock data dictionary showcasing that ANY merchant configuration is 100% dynamic:
 * - Custom spend amount or visit rule (e.g. 30 DH, 50 DH, 80 DH, 100 DH, or 1 visite)
 * - Custom number of stamps (e.g. 5, 6, 8, 10)
 * - Custom reward type (Free product, % discount, DH discount, gift)
 */
const MOCK_MERCHANTS = {
  // 1. Café Atlas (8 tampons, 50 DH, Free coffee)
  'cafe-atlas': {
    id: 'm-cafe-atlas',
    name: 'Café Atlas',
    category: 'Café & Restaurant',
    location: 'Agadir, Maroc',
    logo: null,
    rating: 4.8,
    membersCount: 248,
    program: {
      status: 'active',
      ruleValue: '50 DH',
      ruleLabel: '= 1 tampon',
      stampsRequired: 8,
      rewardType: 'FREE_PRODUCT',
      rewardText: '1 café offert',
      rewardTag: 'OFFERT',
      rewardImage: null,
      validity: 'Valable tous les jours',
    },
    isMember: false,
    currentStamps: 4, // 4 active stamps for visual demonstration
  },

  // 2. Barber Élégance (5 tampons, 1 visite = 1 tampon, 1 coupe offerte)
  'barber-elegance': {
    id: 'm-barber-elegance',
    name: 'Barber Élégance',
    category: 'Salon de coiffure',
    location: 'Casablanca, Maroc',
    logo: null,
    rating: 4.9,
    membersCount: 184,
    program: {
      status: 'active',
      ruleValue: '1 visite',
      ruleLabel: '= 1 tampon',
      stampsRequired: 5,
      rewardType: 'FREE_PRODUCT',
      rewardText: '1 coupe offerte',
      rewardTag: 'OFFERT',
      rewardImage: null,
      validity: 'Valable du Lundi au Samedi',
    },
    isMember: false,
    currentStamps: 2,
  },

  // 3. Burger Grill (6 tampons, 70 DH = 1 tampon, -20% sur l'addition)
  'burger-grill': {
    id: 'm-burger-grill',
    name: 'Burger & Co',
    category: 'Restauration rapide',
    location: 'Marrakech, Maroc',
    logo: null,
    rating: 4.7,
    membersCount: 312,
    program: {
      status: 'active',
      ruleValue: '70 DH',
      ruleLabel: '= 1 tampon',
      stampsRequired: 6,
      rewardType: 'DISCOUNT',
      rewardText: '-20% sur l\'addition',
      rewardTag: 'RÉDUCTION',
      rewardImage: null,
      validity: 'Valable sur place & à emporter',
    },
    isMember: false,
    currentStamps: 3,
  },

  // 4. Boutique Mode & Chic (10 tampons, 100 DH = 1 tampon, 50 DH de réduction)
  'boutique-mode': {
    id: 'm-boutique-mode',
    name: 'Boutique Mode & Chic',
    category: 'Prêt-à-porter',
    location: 'Rabat, Maroc',
    logo: null,
    rating: 4.8,
    membersCount: 420,
    program: {
      status: 'active',
      ruleValue: '100 DH',
      ruleLabel: '= 1 tampon',
      stampsRequired: 10,
      rewardType: 'DISCOUNT',
      rewardText: '50 DH de réduction',
      rewardTag: 'RÉDUCTION',
      rewardImage: null,
      validity: 'Valable sur toute la collection',
    },
    isMember: false,
    currentStamps: 5,
  },

  // Demo Auth
  'demo-auth': {
    id: 'm-cafe-atlas',
    name: 'Café Atlas',
    category: 'Café & Restaurant',
    location: 'Agadir, Maroc',
    logo: null,
    rating: 4.8,
    membersCount: 248,
    program: {
      status: 'active',
      ruleValue: '50 DH',
      ruleLabel: '= 1 tampon',
      stampsRequired: 8,
      rewardType: 'FREE_PRODUCT',
      rewardText: '1 café offert',
      rewardTag: 'OFFERT',
      rewardImage: null,
      validity: 'Valable tous les jours',
    },
    isMember: false,
    currentStamps: 4,
    isAuthenticated: true,
  },

  // Demo Joined (Already member)
  'demo-joined': {
    id: 'm-cafe-atlas',
    name: 'Café Atlas',
    category: 'Café & Restaurant',
    location: 'Agadir, Maroc',
    logo: null,
    rating: 4.8,
    membersCount: 248,
    program: {
      status: 'active',
      ruleValue: '50 DH',
      ruleLabel: '= 1 tampon',
      stampsRequired: 8,
      rewardType: 'FREE_PRODUCT',
      rewardText: '1 café offert',
      rewardTag: 'OFFERT',
      rewardImage: null,
      validity: 'Valable tous les jours',
    },
    isMember: true,
    currentStamps: 3,
  },

  // Demo Paused
  'demo-paused': {
    id: 'm-cafe-atlas',
    name: 'Café Atlas',
    category: 'Café & Restaurant',
    location: 'Agadir, Maroc',
    logo: null,
    rating: 4.8,
    membersCount: 248,
    program: {
      status: 'paused',
      ruleValue: '50 DH',
      ruleLabel: '= 1 tampon',
      stampsRequired: 8,
      rewardType: 'FREE_PRODUCT',
      rewardText: '1 café offert',
      rewardTag: 'OFFERT',
      rewardImage: null,
      validity: 'Valable tous les jours',
    },
    isMember: false,
    currentStamps: 0,
  },
};

/**
 * Service for fetching Merchant and Loyalty Program join data.
 */
export const merchantService = {
  /**
   * Fetch join data by QR/NFC token.
   * @param {string} token
   * @returns {Promise<Object>}
   */
  async getJoinData(token) {
    try {
      const response = await api.get(`/customer/join/${token}`);
      if (response.data && response.data.success) {
        return response.data.data;
      }
    } catch (err) {
      if (err.response && err.response.status === 404) {
        throw new Error('NOT_FOUND');
      }
      if (token === 'invalid' || token === 'not-found') {
        throw new Error('NOT_FOUND');
      }
    }

    // Fallback to mock dictionary for demo and showcase
    if (MOCK_MERCHANTS[token]) {
      return MOCK_MERCHANTS[token];
    }

    if (token === 'invalid' || token === 'not-found' || token?.startsWith('invalid-')) {
      throw new Error('NOT_FOUND');
    }

    // Default dynamic fallback
    return {
      id: `m-${token}`,
      name: 'Café Atlas',
      category: 'Café & Restaurant',
      location: 'Agadir, Maroc',
      logo: null,
      rating: 4.8,
      membersCount: 248,
      program: {
        status: 'active',
        ruleValue: '50 DH',
        ruleLabel: '= 1 tampon',
        stampsRequired: 8,
        rewardType: 'FREE_PRODUCT',
        rewardText: '1 café offert',
        rewardTag: 'OFFERT',
        rewardImage: null,
        validity: 'Valable tous les jours',
      },
      isMember: false,
      currentStamps: 4,
    };
  },
};

export default merchantService;
