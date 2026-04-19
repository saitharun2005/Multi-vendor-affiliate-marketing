import type { EngagementStatus, Deal } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://dealdropbackend.onrender.com';

export const engagementService = {
    /**
     * Like a deal
     */
    async likeDeal(userId: string, dealId: string): Promise<{
        success: boolean;
        message: string;
        liked: boolean;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/engagement/like`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                user_id: userId,
                deal_id: dealId,
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to like deal');
        }

        return response.json();
    },

    /**
     * Unlike a deal
     */
    async unlikeDeal(userId: string, dealId: string): Promise<{
        success: boolean;
        message: string;
        liked: boolean;
    }> {
        const response = await fetch(
            `${API_BASE_URL}/api/engagement/like?deal_id=${dealId}&user_id=${userId}`,
            {
                method: 'DELETE',
            }
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to unlike deal');
        }

        return response.json();
    },

    /**
     * Toggle like status
     */
    async toggleLike(userId: string, dealId: string, currentlyLiked: boolean): Promise<{
        success: boolean;
        message: string;
        liked: boolean;
    }> {
        if (currentlyLiked) {
            return this.unlikeDeal(userId, dealId);
        } else {
            return this.likeDeal(userId, dealId);
        }
    },

    /**
     * Save a deal
     */
    async saveDeal(userId: string, dealId: string): Promise<{
        success: boolean;
        message: string;
        saved: boolean;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/engagement/save`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                user_id: userId,
                deal_id: dealId,
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to save deal');
        }

        return response.json();
    },

    /**
     * Unsave a deal
     */
    async unsaveDeal(userId: string, dealId: string): Promise<{
        success: boolean;
        message: string;
        saved: boolean;
    }> {
        const response = await fetch(
            `${API_BASE_URL}/api/engagement/save?deal_id=${dealId}&user_id=${userId}`,
            {
                method: 'DELETE',
            }
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to unsave deal');
        }

        return response.json();
    },

    /**
     * Toggle save status
     */
    async toggleSave(userId: string, dealId: string, currentlySaved: boolean): Promise<{
        success: boolean;
        message: string;
        saved: boolean;
    }> {
        if (currentlySaved) {
            return this.unsaveDeal(userId, dealId);
        } else {
            return this.saveDeal(userId, dealId);
        }
    },

    /**
     * Get user's saved deals
     */
    async getSavedDeals(userId: string): Promise<{
        user_id: string;
        saved_deals: Deal[];
        count: number;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/engagement/saved?user_id=${userId}`);

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to get saved deals');
        }

        return response.json();
    },

    /**
     * Track a share
     */
    async shareDeal(
        dealId: string,
        platform: 'whatsapp' | 'telegram' | 'twitter' | 'facebook' | 'copy_link' | 'other',
        userId?: string
    ): Promise<{
        success: boolean;
        message: string;
        share_id: string | null;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/engagement/share`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                deal_id: dealId,
                platform: platform,
                user_id: userId,
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to track share');
        }

        return response.json();
    },

    /**
     * Get engagement status for a deal
     */
    async getEngagementStatus(dealId: string, userId?: string): Promise<EngagementStatus> {
        const url = userId
            ? `${API_BASE_URL}/api/engagement/status/${dealId}?user_id=${userId}`
            : `${API_BASE_URL}/api/engagement/status/${dealId}`;

        const response = await fetch(url);

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to get engagement status');
        }

        return response.json();
    },

    /**
     * Helper to copy link and track share
     */
    async copyLinkAndTrack(dealId: string, url: string, userId?: string): Promise<boolean> {
        try {
            await navigator.clipboard.writeText(url);
            await this.shareDeal(dealId, 'copy_link', userId);
            return true;
        } catch (error) {
            console.error('Failed to copy link:', error);
            return false;
        }
    },
};
