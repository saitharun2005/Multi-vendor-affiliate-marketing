import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { PriceTrend } from '../types';

interface PriceTrendBadgeProps {
    trend: PriceTrend;
    compact?: boolean;
}

export const PriceTrendBadge = ({ trend, compact = false }: PriceTrendBadgeProps) => {
    const getTrendIcon = () => {
        switch (trend.trend) {
            case 'decreasing':
                return <TrendingDown size={16} className="text-green-600" />;
            case 'increasing':
                return <TrendingUp size={16} className="text-red-600" />;
            case 'stable':
                return <Minus size={16} className="text-gray-600" />;
            default:
                return null;
        }
    };

    const getTrendColor = () => {
        switch (trend.trend) {
            case 'decreasing':
                return 'bg-green-100 text-green-800 border-green-200';
            case 'increasing':
                return 'bg-red-100 text-red-800 border-red-200';
            case 'stable':
                return 'bg-gray-100 text-gray-800 border-gray-200';
            default:
                return 'bg-gray-100 text-gray-600 border-gray-200';
        }
    };

    const getTrendText = () => {
        const absChange = Math.abs(trend.change_percentage);
        if (trend.trend === 'decreasing') {
            return `↓ ${absChange.toFixed(1)}%`;
        } else if (trend.trend === 'increasing') {
            return `↑ ${absChange.toFixed(1)}%`;
        } else {
            return 'Stable';
        }
    };

    if (compact) {
        return (
            <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${getTrendColor()}`}>
                {getTrendIcon()}
                <span>{getTrendText()}</span>
            </div>
        );
    }

    return (
        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${getTrendColor()}`}>
            {getTrendIcon()}
            <div className="flex flex-col">
                <span className="text-xs font-medium">Price Trend</span>
                <span className="text-sm font-bold">{getTrendText()}</span>
            </div>
        </div>
    );
};

interface PriceComparisonProps {
    currentPrice: number;
    lowestPrice: number;
    highestPrice: number;
    currency?: string;
}

export const PriceComparison = ({
    currentPrice,
    lowestPrice,
    highestPrice,
    currency = '₹'
}: PriceComparisonProps) => {
    const isLowest = currentPrice === lowestPrice;
    const savingsFromHighest = highestPrice - currentPrice;
    const savingsPercentage = ((savingsFromHighest / highestPrice) * 100).toFixed(1);

    return (
        <div className="space-y-2">
            <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900">
                    {currency}{currentPrice.toLocaleString()}
                </span>
                {isLowest && (
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded">
                        BEST PRICE
                    </span>
                )}
            </div>

            <div className="flex items-center gap-4 text-sm text-gray-600">
                <div>
                    <span className="text-gray-500">Lowest: </span>
                    <span className="font-semibold">{currency}{lowestPrice.toLocaleString()}</span>
                </div>
                <div>
                    <span className="text-gray-500">Highest: </span>
                    <span className="font-semibold">{currency}{highestPrice.toLocaleString()}</span>
                </div>
            </div>

            {!isLowest && savingsFromHighest > 0 && (
                <div className="text-sm text-green-600 font-medium">
                    Save {currency}{savingsFromHighest.toLocaleString()} ({savingsPercentage}%) from highest price
                </div>
            )}
        </div>
    );
};

interface QualityBadgeProps {
    qualityScore: number;
    engagementCount: number;
}

export const QualityBadge = ({ qualityScore, engagementCount }: QualityBadgeProps) => {
    const getQualityLevel = () => {
        if (qualityScore >= 80) return { label: 'Hot Deal', color: 'bg-red-500 text-white' };
        if (qualityScore >= 60) return { label: 'Good Deal', color: 'bg-orange-500 text-white' };
        if (qualityScore >= 40) return { label: 'Fair Deal', color: 'bg-yellow-500 text-white' };
        return { label: 'New', color: 'bg-gray-500 text-white' };
    };

    const quality = getQualityLevel();

    return (
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold ${quality.color}`}>
            <span>{quality.label}</span>
            {engagementCount > 0 && (
                <span className="text-xs opacity-90">• {engagementCount} interactions</span>
            )}
        </div>
    );
};
