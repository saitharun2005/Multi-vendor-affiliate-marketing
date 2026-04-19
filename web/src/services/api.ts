import type { ProductData, PreviewRequest, ErrorResponse } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'https://dealdropbackend.onrender.com';

/**
 * Fetch product preview from backend API
 */
export async function fetchProductPreview(url: string): Promise<ProductData> {
    const response = await fetch(`${API_URL}/preview`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url } as PreviewRequest),
    });

    if (!response.ok) {
        const error: ErrorResponse = await response.json();
        throw new Error(error.detail || error.error || 'Failed to fetch product preview');
    }

    return response.json();
}

/**
 * Check API health
 */
export async function checkHealth(): Promise<{ status: string; cache: any }> {
    const response = await fetch(`${API_URL}/health`);
    return response.json();
}
