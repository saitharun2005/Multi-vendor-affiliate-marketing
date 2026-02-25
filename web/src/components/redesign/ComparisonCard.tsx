import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, TrendingDown, ArrowRight } from 'lucide-react';
import type { Deal } from '../../types';

interface ComparisonCardProps {
    deal: Deal;
}

export const ComparisonCard: React.FC<ComparisonCardProps> = ({ deal }) => {
    // Simulated comparative data
    const platforms = [
        { name: 'Amazon', price: Number(deal.price), logo: 'https://www.google.com/s2/favicons?domain=amazon.in&sz=32' },
        { name: 'Flipkart', price: Number(deal.price) + 200, logo: 'https://www.google.com/s2/favicons?domain=flipkart.com&sz=32' },
        { name: 'Myntra', price: Number(deal.price) + 150, logo: 'https://www.google.com/s2/favicons?domain=myntra.com&sz=32' },
    ];

    const minPrice = Math.min(...platforms.map(p => p.price));

    return (
        <div className="w-full glass-v2 rounded-[32px] p-8 border-2 border-white/50 shadow-xl overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-5">
                <TrendingDown className="w-32 h-32" />
            </div>

            <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center cursor-default">
                {/* Main Product Info */}
                <div className="w-full md:w-1/3 text-center md:text-left">
                    <img src={deal.image_url} alt={deal.title} className="w-32 h-32 object-contain mx-auto md:mx-0 mb-4 mix-blend-multiply" />
                    <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">{deal.title}</h3>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-50 text-green-600 text-xs font-bold ring-1 ring-green-500/20">
                        <Trophy className="w-3 h-3" />
                        Lowest Price Ever
                    </div>
                </div>

                {/* Comparison Bars */}
                <div className="w-full md:flex-1 space-y-6">
                    {platforms.map((p, i) => {
                        const isBest = p.price === minPrice;
                        const barWidth = (minPrice / p.price) * 100;

                        return (
                            <div key={p.name} className="space-y-2">
                                <div className="flex justify-between items-center text-sm">
                                    <div className="flex items-center gap-2">
                                        <img src={p.logo} alt={p.name} className="w-5 h-5 rounded-md" />
                                        <span className={`font-bold ${isBest ? 'text-gray-900' : 'text-gray-400'}`}>{p.name}</span>
                                    </div>
                                    <span className={`font-black ${isBest ? 'text-primary' : 'text-gray-500'}`}>₹{p.price}</span>
                                </div>

                                <div className="relative h-3 bg-gray-100 rounded-full overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${barWidth}%` }}
                                        transition={{ delay: i * 0.1, duration: 1, ease: "circOut" }}
                                        className={`h-full rounded-full ${isBest ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : 'bg-gray-300'}`}
                                    />
                                    {isBest && (
                                        <motion.div
                                            animate={{ opacity: [0, 1, 0] }}
                                            transition={{ duration: 1.5, repeat: Infinity }}
                                            className="absolute inset-0 bg-white/30"
                                        />
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="mt-8 pt-6 border-t border-gray-100 flex justify-between items-center">
                <p className="text-xs text-gray-400 font-medium">Prices updated 2 mins ago</p>
                <button className="flex items-center gap-2 text-sm font-bold text-primary hover:gap-3 transition-all">
                    View all platforms <ArrowRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};
