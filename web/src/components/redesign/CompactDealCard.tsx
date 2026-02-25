import React from 'react';
import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import type { Deal } from '../../types';

interface CompactDealCardProps {
    deal: Deal;
}

export const CompactDealCard: React.FC<CompactDealCardProps> = ({ deal }) => {
    const isAmazon = deal.platform === 'amazon';
    const platformColor = isAmazon ? 'bg-[#FF9900]/10 text-[#FF9900] border-[#FF9900]/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20';
    const glowClass = isAmazon ? 'group-hover:shadow-[#FF9900]/20' : 'group-hover:shadow-blue-500/20';

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`group relative glass-v2-panel p-4 rounded-3xl border-2 border-transparent hover:border-white/50 transition-all duration-500 cursor-pointer ${glowClass}`}
        >
            <div className="flex flex-col gap-4">
                {/* Asymmetric Image Container (Bento style) */}
                <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-gray-50 border border-gray-100">
                    <motion.img
                        whileHover={{ scale: 1.1, rotate: 2 }}
                        src={deal.image_url}
                        alt={deal.title}
                        className="w-full h-full object-contain p-4 mix-blend-multiply transition-transform duration-500"
                    />

                    {/* Platform Badge (Glow) */}
                    <div className={`absolute top-3 left-3 px-2 py-1 rounded-lg border text-[10px] font-black uppercase tracking-widest backdrop-blur-md ${platformColor}`}>
                        {deal.platform}
                    </div>
                </div>

                {/* Content */}
                <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                        <h4 className="text-sm font-bold text-gray-900 leading-snug line-clamp-2 min-h-[40px]">
                            {deal.title}
                        </h4>
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                            <motion.span
                                whileHover={{ scale: 1.1, x: 5 }}
                                className="text-lg font-black text-gray-900"
                            >
                                ₹{deal.price}
                            </motion.span>
                            <span className="text-[10px] font-medium text-gray-400">Low Price</span>
                        </div>

                        <div className="flex gap-1">
                            <button className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-primary hover:text-white transition-all transform hover:rotate-12">
                                <ExternalLink className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Progress Skeleton Morphs into Real Content - Placeholder indicator */}
            {!deal.id && <div className="absolute inset-0 bg-white/80 animate-pulse rounded-3xl" />}
        </motion.div>
    );
};
