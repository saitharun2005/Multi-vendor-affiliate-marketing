import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { ProductData } from '../../types';

interface CardProps {
    product: ProductData;
    index?: number;
    onDelete?: () => void;
    onEdit?: () => void;
}

export const MagazineCard: React.FC<CardProps> = ({ product, index = 0 }) => {
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group relative h-[500px] w-full border border-gray-100 bg-white p-6 shadow-sm transition-all duration-500 hover:shadow-2xl"
        >
            <div className="flex h-full flex-col border-t-4 border-gray-900 pt-8">
                <div className="flex justify-between items-start gap-4 mb-8">
                    <h2 className="font-display text-[2.5rem] font-bold leading-[0.9] tracking-tighter text-gray-900 group-hover:text-primary transition-colors">
                        {product.title.split(' ').slice(0, 3).join(' ')}
                    </h2>
                    <div className="text-right">
                        <span className="font-accent text-display-lg text-gray-900">
                            ₹{product.price}
                        </span>
                        <p className="font-sans text-caption text-gray-400 font-bold uppercase tracking-widest">
                            Best Value
                        </p>
                    </div>
                </div>

                <div className="relative flex-1 bg-gray-50 overflow-hidden">
                    <img
                        src={product.image}
                        alt={product.title}
                        className="h-full w-full object-cover mix-blend-multiply opacity-90 transition-all duration-700 group-hover:scale-105 group-hover:opacity-100"
                    />

                    {/* Reveal Overlay */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center p-8 backdrop-blur-sm">
                        <div className="text-center text-white space-y-4 translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                            <p className="font-sans text-body line-clamp-3">{product.title}</p>
                            <button className="inline-flex items-center gap-2 font-display text-body-lg font-bold border-b-2 border-white pb-1 hover:text-primary hover:border-primary transition-all">
                                VIEW FEATURED <ArrowUpRight className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="mt-6 flex justify-between items-center px-2">
                    <span className="font-sans text-caption font-black tracking-widest text-gray-400 uppercase">
                        Magazine Issue {new Date().getFullYear()}
                    </span>
                    <div className="flex gap-1">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="w-1 h-1 rounded-full bg-gray-200 group-hover:bg-primary" />
                        ))}
                    </div>
                </div>
            </div>
        </motion.div>
    );
};
