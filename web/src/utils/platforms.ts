import type { Platform } from '../types';

export const PLATFORM_ORDER = [
    'amazon',
    'flipkart',
    'myntra',
    'ajio',
    'meesho',
    'jiomart',
    'croma',
    'reliancedigital',
    'tatacliq',
    'nykaa'
] as const;

export type KnownPlatform = typeof PLATFORM_ORDER[number];

export const PLATFORM_NAMES: Record<KnownPlatform, string> = {
    amazon: 'Amazon',
    flipkart: 'Flipkart',
    myntra: 'Myntra',
    ajio: 'Ajio',
    meesho: 'Meesho',
    jiomart: 'JioMart',
    croma: 'Croma',
    reliancedigital: 'Reliance Digital',
    tatacliq: 'Tata Cliq',
    nykaa: 'Nykaa'
};

export const PLATFORM_LOGOS: Record<KnownPlatform, string> = {
    amazon: 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Amazon_icon.svg',
    flipkart: 'https://uxwing.com/wp-content/themes/uxwing/download/brands-and-social-media/flipkart-icon.png',
    myntra: 'https://upload.wikimedia.org/wikipedia/commons/b/bc/Myntra_Logo.png',
    ajio: 'https://assets.ajio.com/static/img/Ajio-Logo.svg',
    meesho: 'https://logo.clearbit.com/meesho.com',
    jiomart: 'https://logo.clearbit.com/jiomart.com',
    croma: 'https://logo.clearbit.com/croma.com',
    reliancedigital: 'https://logo.clearbit.com/reliancedigital.in',
    tatacliq: 'https://logo.clearbit.com/tatacliq.com',
    nykaa: 'https://logo.clearbit.com/nykaa.com'
};

export const PLATFORM_COLORS: Record<KnownPlatform, string> = {
    amazon: 'from-orange-400 to-yellow-500',
    flipkart: 'from-blue-400 to-blue-600',
    myntra: 'from-pink-500 to-red-500',
    ajio: 'from-gray-700 to-black',
    meesho: 'from-pink-400 to-purple-500',
    jiomart: 'from-emerald-400 to-emerald-600',
    croma: 'from-green-400 to-lime-500',
    reliancedigital: 'from-blue-700 to-cyan-500',
    tatacliq: 'from-rose-500 to-red-600',
    nykaa: 'from-fuchsia-500 to-pink-500'
};

const PLATFORM_SET = new Set<string>(PLATFORM_ORDER);

export const normalizePlatform = (value?: any): Platform => {
    if (!value || typeof value !== 'string') return 'unknown';
    const normalized = value.toLowerCase().trim().replace(/[^a-z]/g, '');
    return PLATFORM_SET.has(normalized) ? (normalized as Platform) : 'unknown';
};
