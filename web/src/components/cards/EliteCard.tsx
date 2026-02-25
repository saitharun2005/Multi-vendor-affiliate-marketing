import React from 'react';
import { motion } from 'framer-motion';
import {
    Heart,
    Share2,
    Clock,
    User,
    ArrowRight,
    Eye
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Deal, Platform } from '../../types';

interface EliteCardProps {
    deal: Deal;
    index?: number;
    onSave?: (id: string) => void;
    onShare?: (id: string) => void;
    onDelete?: (id: string) => void;
    onEdit?: (id: string) => void;
}

const getPlatformResources = (platform: Platform) => {
    switch (platform) {
        case 'flipkart': return {
            bg: 'bg-gradient-to-br from-blue-50 via-sky-50 to-cyan-50',
            badge: 'bg-blue-600',
            label: 'FLIPKART'
        };
        case 'amazon': return {
            bg: 'bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50',
            badge: 'bg-orange-600',
            label: 'AMAZON'
        };
        case 'myntra': return {
            bg: 'bg-gradient-to-br from-pink-50 via-rose-50 to-red-50',
            badge: 'bg-pink-600',
            label: 'MYNTRA'
        };
        case 'meesho': return {
            bg: 'bg-gradient-to-br from-purple-50 via-fuchsia-50 to-pink-50',
            badge: 'bg-purple-600',
            label: 'MEESHO'
        };
        case 'tatacliq': return {
            bg: 'bg-gradient-to-br from-slate-50 via-gray-50 to-zinc-50',
            badge: 'bg-slate-700',
            label: 'TATACLIQ'
        };
        default: return {
            bg: 'bg-gradient-to-br from-gray-50 via-slate-50 to-zinc-50',
            badge: 'bg-slate-600',
            label: platform?.toUpperCase() || 'DEAL'
        };
    }
};

export const EliteCard: React.FC<EliteCardProps> = ({
    deal,
    index = 0,
    onSave,
    onShare,
    onDelete,
    onEdit
}) => {
    const navigate = useNavigate();
    const resources = getPlatformResources(deal.platform);

    const timeAgo = (dateStr: string) => {
        const seconds = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / 1000);
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
        return `${Math.floor(seconds / 86400)}d`;
    };

    const discount = deal.price && deal.original_link ?
        Math.round((1 - (Number(deal.price) / (Number(deal.price) + 500))) * 100) : 15;

    const handleCardClick = () => {
        // Navigate to deal detail page, passing deal state for instant display
        if (deal.id && deal.id !== 'preview') {
            navigate(`/deal/${deal.id}`, { state: { deal } });
        } else if (deal.profit_link || deal.original_link) {
            // For preview cards, navigate using the URL
            navigate(`/deal/preview`, {
                state: {
                    deal,
                    productUrl: deal.profit_link || deal.original_link
                }
            });
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.05, duration: 0.4 }}
            className="group h-full"
        >
            {/* ULTRA-COMPACT CARD - 370px height (350px sm) */}
            <div
                className="flex flex-col h-[350px] sm:h-[370px] rounded-2xl overflow-hidden bg-white/90 backdrop-blur-xl border border-gray-200/80 shadow-lg shadow-gray-900/5 hover:shadow-xl hover:shadow-gray-900/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer"
                onClick={handleCardClick}
            >

                {/* IMAGE SECTION - 180px height */}
                <div className={`h-[160px] sm:h-[180px] flex-shrink-0 relative overflow-hidden transition-colors duration-500 ${resources.bg}`}>
                    {/* Platform Badge - compact */}
                    <div className="absolute top-2.5 left-2.5 z-10">
                        <span className={`inline-block px-2.5 py-1 text-[9px] font-display font-bold tracking-wider text-white rounded-full shadow-md transition-transform group-hover:scale-105 ${resources.badge}`}>
                            {resources.label}
                        </span>
                    </div>

                    {/* Discount Badge - smaller rounded */}
                    <div className="absolute top-2.5 right-2.5 z-10 transition-transform group-hover:scale-110">
                        <div className="flex flex-col items-center justify-center w-10 h-10 bg-gradient-to-br from-red-500 to-pink-500 rounded-full shadow-md border border-white/20">
                            <span className="text-[10px] font-black text-white leading-none">{discount}%</span>
                            <span className="text-[7px] font-semibold text-white/90 leading-none mt-0.5 uppercase">OFF</span>
                        </div>
                    </div>

                    {/* Product Image - mix-blend-multiply for light theme perfection */}
                    <img
                        src={deal.image_url}
                        alt={deal.title}
                        className="w-full h-full object-contain p-3 mix-blend-multiply transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                    />

                    {/* Admin Actions */}
                    {(onDelete || onEdit) && (
                        <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {onEdit && (
                                <button onClick={(e) => { e.stopPropagation(); onEdit(deal.id); }} className="p-1.5 rounded-full bg-white/90 text-gray-700 hover:bg-white shadow-md transition-all active:scale-95">
                                    <span className="w-2 h-2 block border-t-2 border-r-2 border-current rotate-45" />
                                </button>
                            )}
                            {onDelete && (
                                <button onClick={(e) => { e.stopPropagation(); onDelete(deal.id); }} className="p-1.5 rounded-full bg-rose-500 text-white hover:bg-rose-600 shadow-md transition-all active:scale-95">
                                    <div className="w-2 h-2 relative">
                                        <div className="absolute inset-0 border-r-2 border-current rotate-45 left-1/2" />
                                        <div className="absolute inset-0 border-r-2 border-current -rotate-45 left-1/2" />
                                    </div>
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* CONTENT SECTION - Ultra High Density */}
                <div className="flex-1 flex flex-col p-3 sm:p-3.5 bg-white/50 space-y-2">
                    {/* Row 1: Title - Sora, limit to 2 lines */}
                    <h3 className="font-display font-semibold text-xs sm:text-sm text-gray-900 line-clamp-2 leading-tight min-h-[30px] mb-1.5">
                        {deal.title}
                    </h3>

                    {/* Row 2: Price + Views (Merged into SAME ROW) */}
                    <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-display font-bold text-lg sm:text-xl text-indigo-600">
                                ₹{Number(deal.price).toLocaleString()}
                            </span>
                            <span className="font-sans font-normal text-[10px] text-gray-400 line-through">
                                ₹{(Number(deal.price) + 500).toLocaleString()}
                            </span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] font-medium text-gray-400 font-sans uppercase tracking-tight">
                            <Eye size={11} className="text-gray-300" />
                            <span>{deal.clicks || 0}</span>
                        </div>
                    </div>

                    {/* Row 3: HOT Badge + Curator + Time */}
                    <div className="flex items-center gap-2 text-[10px] font-medium text-gray-500 font-sans uppercase tracking-wide mb-2">
                        <span className="px-2 py-0.5 text-[8px] font-display font-bold text-emerald-700 bg-emerald-50 rounded-full border border-emerald-100 uppercase tracking-tight">
                            HOT
                        </span>
                        <div className="flex items-center gap-1 min-w-0">
                            <User size={11} className="text-indigo-400" />
                            <span className="truncate max-w-[60px]">{deal.username || 'COLL'}</span>
                        </div>
                        <span className="text-gray-200">•</span>
                        <div className="flex items-center gap-1 flex-shrink-0">
                            <Clock size={11} />
                            <span>{timeAgo(deal.created_at)}</span>
                        </div>
                    </div>

                    {/* Action Buttons - Minimum Spacing */}
                    <div className="mt-auto flex items-center gap-1.5 pt-2 border-t border-gray-50">
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={(e) => { e.stopPropagation(); onSave?.(deal.id); }}
                            className="p-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-100 text-gray-400 hover:text-rose-500 transition-all"
                        >
                            <Heart size={14} />
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={(e) => { e.stopPropagation(); onShare?.(deal.id); }}
                            className="p-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-100 text-gray-400 hover:text-indigo-500 transition-all"
                        >
                            <Share2 size={14} />
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.02, boxShadow: '0 8px 20px -5px rgba(59, 130, 246, 0.3)' }}
                            whileTap={{ scale: 0.98 }}
                            onClick={(e) => { e.stopPropagation(); window.open(deal.profit_link || deal.original_link, '_blank'); }}
                            className="flex-1 h-8 sm:h-8.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-[9px] sm:text-[10px] font-display font-bold tracking-widest uppercase flex items-center justify-center gap-1 transition-all shadow-md shadow-blue-500/10"
                        >
                            GET DEAL <ArrowRight size={13} />
                        </motion.button>
                    </div>
                </div>
            </div>

            {/* Hover Shine Effect */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-white/20 to-transparent pointer-events-none rounded-2xl" />
        </motion.div>
    );
};

export default React.memo(EliteCard, (prev, next) => prev.deal.id === next.deal.id);
