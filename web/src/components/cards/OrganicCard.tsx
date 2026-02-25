import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import type { ProductData } from '../../types';

interface CardProps {
    product: ProductData;
    index?: number;
    onDelete?: () => void;
    onEdit?: () => void;
}

export const OrganicCard: React.FC<CardProps> = ({ product, index = 0 }) => {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="group relative flex flex-col items-center gap-6 p-4"
        >
            {/* Morphing Organic Container */}
            <motion.div
                animate={{
                    borderRadius: ["30% 70% 70% 30% / 30% 30% 70% 70%", "60% 40% 30% 70% / 60% 30% 70% 40%", "30% 70% 70% 30% / 30% 30% 70% 70%"]
                }}
                transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}
                className="relative h-64 w-full overflow-hidden bg-white p-2 shadow-2xl transition-transform duration-500 group-hover:scale-105"
            >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-secondary/5" />
                <img
                    src={product.image}
                    alt={product.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />

                {/* Floating Interactive Badge */}
                <div className="absolute bottom-4 right-4">
                    <div className="flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 backdrop-blur-md">
                        <Sparkles className="h-3 w-3 text-yellow-500" />
                        <span className="text-[10px] font-black text-gray-900 tracking-tighter uppercase">Fresh</span>
                    </div>
                </div>
            </motion.div>

            {/* Details Area */}
            <div className="text-center space-y-2 max-w-[240px]">
                <h3 className="font-display text-heading line-clamp-1 leading-tight group-hover:text-primary transition-colors">
                    {product.title}
                </h3>
                <p className="font-sans text-body-sm text-gray-500 line-clamp-1">
                    {product.store} Exclusive
                </p>
                <div className="inline-block px-4 py-2 rounded-2xl bg-gray-50 group-hover:bg-primary group-hover:text-white transition-all">
                    <span className="font-accent text-price">₹{product.price}</span>
                </div>
            </div>
        </motion.div>
    );
};
