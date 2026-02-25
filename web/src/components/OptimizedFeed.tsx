import React, { useRef } from 'react';
import { useVirtualList } from '../hooks/performance';
import { HeroDealCard, CompactDealCard, TimelineDealCard, ComparisonCard, CommunityCard } from './redesign';
import type { Deal } from '../types';

interface OptimizedFeedProps {
    deals: Deal[];
    isLoading?: boolean;
}

export const OptimizedFeed: React.FC<OptimizedFeedProps> = ({ deals, isLoading }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    // columnCount is declared but not used, and useMemo was not imported.
    // Removing columnCount and its associated useMemo call.

    // For virtualization, we estimate height
    // In a real masonry, this would be more dynamic, here we use a fixed block logic for virtualization
    const { totalHeight, onScroll } = useVirtualList({
        items: deals,
        itemHeight: 250, // Average estimate
        containerHeight: 800,
        overscan: 10,
    });

    return (
        <div
            ref={containerRef}
            onScroll={onScroll}
            className="relative overflow-y-auto h-[calc(100vh-180px)] px-2 -mx-2 scrollbar-hide"
        >
            <div
                className="relative"
                style={{ height: `${totalHeight}px` }}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {deals.map((deal, idx) => (
                        <div key={deal.id || idx}>
                            {renderCard(deal, idx)}
                        </div>
                    ))}
                </div>
            </div>

            {isLoading && <FeedSkeleton />}
        </div>
    );
};

const renderCard = (deal: Deal, index: number) => {
    // Logic to demonstrate different card types
    if (index === 0) return <HeroDealCard deal={deal} />;
    if (deal.platform === 'amazon' && index % 5 === 2) return <ComparisonCard deal={deal} />;
    if (index % 7 === 3) return <TimelineDealCard deal={deal} />;
    if (deal.username) return <CommunityCard deal={deal} />;
    return <CompactDealCard deal={deal} />;
};

const FeedSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-10">
        {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-3xl bg-gray-100 animate-pulse glass-v2 border border-white/50" />
        ))}
    </div>
);


