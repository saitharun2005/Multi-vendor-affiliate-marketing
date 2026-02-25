import React from 'react';
import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import type { ProductData } from '../../types';

interface CardProps {
    product: ProductData;
    index?: number;
    onDelete?: () => void;
    onEdit?: () => void;
}

export const HolographicCard: React.FC<CardProps> = ({ product, index = 0 }) => {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="relative p-[2px] transition-transform duration-500 hover:scale-[1.03]"
        >
            {/* Animated Holographic Border Wrapper */}
            <div className="holo-border overflow-hidden rounded-[2.5rem]">
                <div className="glass-strong relative h-[450px] w-full p-6">
                    {/* Shimmer Effect */}
                    <div className="absolute inset-0 animate-pulse bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none" />

                    <div className="flex h-full flex-col justify-between">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 backdrop-blur-md">
                                    <Zap className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                                    <span className="text-[10px] font-black text-white tracking-widest uppercase">Premium</span>
                                </div>
                                <span className="font-accent text-caption text-white/60">#EXCLUSIVE</span>
                            </div>

                            <div className="relative h-56 w-full overflow-hidden rounded-3xl border border-white/20 shadow-2xl">
                                <img
                                    src={product.image}
                                    alt={product.title}
                                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                            </div>

                            <h3 className="font-display text-heading leading-tight text-white line-clamp-2">
                                {product.title}
                            </h3>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-end justify-between">
                                <div>
                                    <p className="font-sans text-caption text-white/50 uppercase font-black tracking-tighter">Current Drop</p>
                                    <span className="font-accent text-[2.5rem] leading-none text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                                        ₹{product.price}
                                    </span>
                                </div>

                                <motion.button
                                    whileHover={{ scale: 1.1, rotate: 5 }}
                                    whileTap={{ scale: 0.9 }}
                                    className="h-14 w-14 rounded-full bg-white text-gray-900 shadow-2xl flex items-center justify-center hover:bg-white transition-all group/btn"
                                >
                                    <Zap className="h-6 w-6 group-hover/btn:fill-primary transition-colors" />
                                </motion.button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};
