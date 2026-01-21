/**
 * Product data model matching backend response
 */
export interface ProductData {
    title: string;
    image: string;
    price: number | null;
    currency: string;
    store: Platform;
    url: string;
}

/**
 * Supported e-commerce platforms
 */
export type Platform = 'amazon' | 'flipkart' | 'myntra' | 'ajio' | 'meesho' | 'unknown';

/**
 * API error response
 */
export interface ErrorResponse {
    error: string;
    detail?: string;
}

/**
 * Preview request payload
 */
export interface PreviewRequest {
    url: string;
}
