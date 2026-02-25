import { useState, useEffect } from 'react';
import { Heart, Bookmark, Share2 } from 'lucide-react';
import { engagementService } from '../services/engagementService';
import type { Deal } from '../types';

interface DealActionsProps {
    deal: Deal;
    userId?: string;
    onUpdate?: (deal: Deal) => void;
}

export const DealActions = ({ deal, userId, onUpdate }: DealActionsProps) => {
    const [isLiked, setIsLiked] = useState(deal.is_liked || false);
    const [isSaved, setIsSaved] = useState(deal.is_saved || false);
    const [likesCount, setLikesCount] = useState(deal.likes_count || 0);
    const [savesCount, setSavesCount] = useState(deal.saves_count || 0);
    const [sharesCount, setSharesCount] = useState(deal.shares_count || 0);
    const [loading, setLoading] = useState(false);

    // Fetch engagement status on mount
    useEffect(() => {
        if (userId) {
            engagementService.getEngagementStatus(deal.id, userId)
                .then(status => {
                    setIsLiked(status.is_liked || false);
                    setIsSaved(status.is_saved || false);
                    setLikesCount(status.likes_count);
                    setSavesCount(status.saves_count);
                    setSharesCount(status.shares_count);
                })
                .catch(err => console.error('Failed to fetch engagement status:', err));
        }
    }, [deal.id, userId]);

    const handleLike = async () => {
        if (!userId) {
            alert('Please login to like deals');
            return;
        }

        setLoading(true);
        try {
            const result = await engagementService.toggleLike(userId, deal.id, isLiked);
            setIsLiked(result.liked);
            setLikesCount(prev => result.liked ? prev + 1 : prev - 1);

            if (onUpdate) {
                onUpdate({ ...deal, is_liked: result.liked, likes_count: likesCount });
            }
        } catch (error) {
            console.error('Failed to toggle like:', error);
            alert('Failed to update like status');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!userId) {
            alert('Please login to save deals');
            return;
        }

        setLoading(true);
        try {
            const result = await engagementService.toggleSave(userId, deal.id, isSaved);
            setIsSaved(result.saved);
            setSavesCount(prev => result.saved ? prev + 1 : prev - 1);

            if (onUpdate) {
                onUpdate({ ...deal, is_saved: result.saved, saves_count: savesCount });
            }
        } catch (error) {
            console.error('Failed to toggle save:', error);
            alert('Failed to update save status');
        } finally {
            setLoading(false);
        }
    };

    const handleShare = async () => {
        const shareUrl = deal.profit_link || deal.original_link;

        // Show share options
        const shareOptions = [
            { name: 'Copy Link', platform: 'copy_link' as const },
            { name: 'WhatsApp', platform: 'whatsapp' as const },
            { name: 'Twitter', platform: 'twitter' as const },
            { name: 'Facebook', platform: 'facebook' as const },
        ];

        // For now, just copy link and track
        try {
            const success = await engagementService.copyLinkAndTrack(deal.id, shareUrl, userId);
            if (success) {
                setSharesCount(prev => prev + 1);
                alert('Link copied to clipboard!');
            }
        } catch (error) {
            console.error('Failed to share:', error);
        }
    };

    return (
        <div className="flex items-center gap-4">
            {/* Like Button */}
            <button
                onClick={handleLike}
                disabled={loading}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${isLiked
                        ? 'bg-red-100 text-red-600 hover:bg-red-200'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
            >
                <Heart
                    size={20}
                    fill={isLiked ? 'currentColor' : 'none'}
                    className="transition-all"
                />
                <span className="font-medium">{likesCount}</span>
            </button>

            {/* Save Button */}
            <button
                onClick={handleSave}
                disabled={loading}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${isSaved
                        ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
            >
                <Bookmark
                    size={20}
                    fill={isSaved ? 'currentColor' : 'none'}
                    className="transition-all"
                />
                <span className="font-medium">{savesCount}</span>
            </button>

            {/* Share Button */}
            <button
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all"
            >
                <Share2 size={20} />
                <span className="font-medium">{sharesCount}</span>
            </button>
        </div>
    );
};
