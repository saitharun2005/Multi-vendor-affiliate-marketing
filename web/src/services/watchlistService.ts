import type { WatchlistItem, PriceAlert } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://dealdropbackend.onrender.com';

export const watchlistService = {
    /**
     * Add product to watchlist
     */
    async addToWatchlist(userId: string, productId: string): Promise<{
        success: boolean;
        message: string;
        watchlist_item: WatchlistItem;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/watchlist/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                user_id: userId,
                product_id: productId,
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to add to watchlist');
        }

        return response.json();
    },

    /**
     * Remove product from watchlist
     */
    async removeFromWatchlist(userId: string, productId: string): Promise<{
        success: boolean;
        message: string;
    }> {
        const response = await fetch(
            `${API_BASE_URL}/api/watchlist/${productId}?user_id=${userId}`,
            {
                method: 'DELETE',
            }
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to remove from watchlist');
        }

        return response.json();
    },

    /**
     * Get user's watchlist
     */
    async getWatchlist(userId: string): Promise<{
        user_id: string;
        watchlist: WatchlistItem[];
        count: number;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/watchlist?user_id=${userId}`);

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to get watchlist');
        }

        return response.json();
    },

    /**
     * Create price alert
     */
    async createPriceAlert(
        userId: string,
        productId: string,
        targetPrice: number,
        platform: string = 'any'
    ): Promise<{
        success: boolean;
        message: string;
        alert: PriceAlert;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/watchlist/alerts`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                user_id: userId,
                product_id: productId,
                target_price: targetPrice,
                platform: platform,
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to create price alert');
        }

        return response.json();
    },

    /**
     * Get user's price alerts
     */
    async getPriceAlerts(userId: string, activeOnly: boolean = true): Promise<{
        user_id: string;
        alerts: PriceAlert[];
        count: number;
    }> {
        const response = await fetch(
            `${API_BASE_URL}/api/watchlist/alerts?user_id=${userId}&active_only=${activeOnly}`
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to get price alerts');
        }

        return response.json();
    },

    /**
     * Update price alert
     */
    async updatePriceAlert(
        alertId: string,
        updates: {
            target_price?: number;
            is_active?: boolean;
        }
    ): Promise<{
        success: boolean;
        message: string;
        alert: PriceAlert | null;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/watchlist/alerts/${alertId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updates),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to update price alert');
        }

        return response.json();
    },

    /**
     * Delete price alert
     */
    async deletePriceAlert(alertId: string): Promise<{
        success: boolean;
        message: string;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/watchlist/alerts/${alertId}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to delete price alert');
        }

        return response.json();
    },
};
