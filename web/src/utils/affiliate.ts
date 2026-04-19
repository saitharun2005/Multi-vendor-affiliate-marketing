const API_URL = import.meta.env.VITE_API_URL || 'https://dealdropbackend.onrender.com';

/**
 * Generates an affiliate profit link via Backend API.
 * @param originalUrl The original product URL
 * @returns Promise<string> The converted affiliate URL
 */
export const generateProfitLink = async (originalUrl: string): Promise<string> => {
    try {
        const response = await fetch(`${API_URL}/affiliate/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url: originalUrl }),
        });

        if (!response.ok) {
            throw new Error('Failed to generate link');
        }

        const data = await response.json();
        return data.profit_link;
    } catch (e) {
        console.error("Affiliate generation failed, using original:", e);
        return originalUrl;
    }
};
