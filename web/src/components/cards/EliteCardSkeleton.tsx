import React from 'react';

export const EliteCardSkeleton: React.FC = () => {
    return (
        <div className="relative h-[350px] sm:h-[370px] rounded-2xl overflow-hidden bg-white/90 border border-gray-100 shadow-lg animate-pulse">
            <div className="relative h-full flex flex-col">
                {/* Image Section Skeleton (180px / h-[180px]) */}
                <div className="h-[160px] sm:h-[180px] bg-gray-50/80 w-full relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" style={{ backgroundSize: '200% 100%' }} />
                </div>

                {/* Content Section Skeleton */}
                <div className="flex-1 flex flex-col p-3 sm:p-3.5 space-y-3 bg-white/50">
                    <div className="space-y-2">
                        {/* Title Skeleton */}
                        <div className="h-3 bg-gray-100 rounded-md w-full" />
                        <div className="h-3 bg-gray-100 rounded-md w-3/4" />

                        {/* Merged Price/Views Row Skeleton */}
                        <div className="flex items-center justify-between pt-1">
                            <div className="h-5 bg-gray-100 rounded-md w-20" />
                            <div className="h-3 bg-gray-50 rounded-md w-10" />
                        </div>

                        {/* HOT + Meta Info Skeleton */}
                        <div className="flex items-center gap-2 pt-2">
                            <div className="h-4 bg-emerald-50/50 rounded-full w-10" />
                            <div className="h-2 bg-gray-50 rounded-full w-20" />
                        </div>
                    </div>

                    {/* Actions Skeleton */}
                    <div className="mt-auto flex items-center gap-1.5 pt-2 border-t border-gray-50">
                        <div className="w-7 h-7 rounded-lg bg-gray-50" />
                        <div className="w-7 h-7 rounded-lg bg-gray-50" />
                        <div className="flex-1 h-8 rounded-lg bg-gray-100" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EliteCardSkeleton;
