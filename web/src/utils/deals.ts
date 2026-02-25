import type { Deal, ProductData } from '../types';
import { normalizePlatform } from './platforms';

export const parseDealPrice = (price?: string | null): number | null => {
    if (price === null || price === undefined || price === '') return null;
    const value = Number(price);
    return Number.isFinite(value) ? value : null;
};

export const normalizeDeal = (deal: Deal): Deal => ({
    ...deal,
    platform: normalizePlatform(deal.platform)
});

export const dealToProductData = (deal: Deal): ProductData => ({
    title: deal.title,
    image: deal.image_url,
    price: parseDealPrice(deal.price),
    currency: 'INR',
    store: normalizePlatform(deal.platform),
    url: deal.profit_link || deal.original_link
});
