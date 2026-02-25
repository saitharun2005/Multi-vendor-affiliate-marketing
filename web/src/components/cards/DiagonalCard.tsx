import React from 'react';
import { motion } from 'framer-motion';
import { ShoppingCart } from 'lucide-react';
import type { ProductData } from '../../types';

interface CardProps {
    product: ProductData;
    index?: number;
}

export const DiagonalCard: React.FC<CardProps> = ({ product, index = 0 }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02, rotate: 2 }}
            className="group relative h-[400px] w-full overflow-hidden rounded-[2rem] bg-white shadow-xl transition-all duration-500 hover:shadow-2xl"
        >
            {/* Angled Image Container */}
            <div className="absolute inset-0 h-full w-full">
                <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <motion.img
                    src={product.image}
                    alt={product.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 85%)' }}
                />
            </div>

            {/* Floating Badge */}
            <div className="absolute top-6 left-6 z-20">
                <motion.div
                    animate={{ scale: [1, 1.1, 1], opacity: [0.8, 1, 0.8] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="rounded-full bg-primary px-4 py-1.5 text-[10px] font-black uppercase tracking-widest text-white shadow-[0_0_20px_rgba(79,70,229,0.5)]"
                >
                    {product.store || 'Elite Deal'}
                </motion.div>
            </div>

            {/* Product Details */}
            <div className="absolute inset-x-0 bottom-0 z-20 p-8 pt-20 transition-transform duration-500 translate-y-4 group-hover:translate-y-0">
                <h3 className="font-display text-heading text-white line-clamp-2 mb-3">
                    {product.title}
                </h3>

                <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                        <span className="font-accent text-price text-white">
                            ₹{product.price}
                        </span>
                        <span className="font-sans text-caption text-gray-400 line-through">
                            ₹{Number(product.price) + 500}
                        </span>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-gray-900 shadow-xl transition-colors hover:bg-primary hover:text-white"
                    >
                        <ShoppingCart className="h-5 w-5" />
                    </motion.button>
                </div>
            </div>
        </motion.div>
    );
};
