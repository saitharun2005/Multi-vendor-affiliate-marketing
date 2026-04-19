import React from 'react';
import { HeroDealCard, CompactDealCard, TimelineDealCard, ComparisonCard, CommunityCard } from './redesign';
import type { Deal } from '../types';

interface OptimizedFeedProps {
    deals: Deal[];
    isLoading?: boolean;
}

export const OptimizedFeed: React.FC<OptimizedFeedProps> = ({ deals, isLoading }) => {
    if (isLoading) {
        return <FeedSkeleton />;
    }

    if (!deals.length) {
        return (
            <div className="py-12 text-center text-slate-500">
                No deals found. Try a different filter or check back in a moment.
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 md:gap-6">
            {deals.map((deal, idx) => (
                <div key={deal.id || idx}>
                    {renderCard(deal, idx)}
                </div>
            ))}
        </div>
    );
};

const renderCard = (deal: Deal, index: number) => {
    if (index === 0) return <HeroDealCard deal={deal} />;
    if (deal.platform === 'amazon' && index % 5 === 2) return <ComparisonCard deal={deal} />;
    if (index % 7 === 3) return <TimelineDealCard deal={deal} />;
    if (deal.username) return <CommunityCard deal={deal} />;
    return <CompactDealCard deal={deal} />;
};

const FeedSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 md:gap-6">
        {[1, 2, 3, 4, 5, 6].map((index) => (
            <div key={index} className="h-64 rounded-3xl bg-slate-100 animate-pulse border border-slate-200" />
        ))}
    </div>
);
