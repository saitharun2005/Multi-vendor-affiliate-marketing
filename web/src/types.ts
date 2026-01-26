export interface Deal {
    id: string;
    title: string;
    description?: string;
    price: string | null;
    profit_link: string;
    original_link: string;
    image_url: string;
    merchant_url: string; // Store name/domain
    platform: Platform;
    posted_by: string | null;
    username?: string; // Stored display name of the poster
    deal_type: 'user_direct' | 'user_converted' | 'admin';
    clicks: number;
    is_premium: boolean;
    status: 'pending' | 'approved' | 'rejected';
    created_at: string;
}

export type Platform = 'amazon' | 'flipkart' | 'myntra' | 'ajio' | 'meesho' | 'unknown';

export interface ProductData {
    title: string;
    image: string;
    price: number | null;
    currency: string;
    store: Platform;
    url: string;
}

export interface ErrorResponse {
    error: string;
    detail?: string;
}

export interface PreviewRequest {
    url: string;
}
