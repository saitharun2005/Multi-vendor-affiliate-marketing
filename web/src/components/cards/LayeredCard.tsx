import React from 'react';
import { motion, useMotionValue, useTransform, useSpring } from 'framer-motion';
import { ShoppingCart } from 'lucide-react';
import type { ProductData } from '../../types';

interface CardProps {
    product: ProductData;
    index?: number;
    onDelete?: () => void;
    onEdit?: () => void;
}

export const LayeredCard: React.FC<CardProps> = ({ product, index = 0 }) => {
    const x = useMotionValue(0);
    const y = useMotionValue(0);

    const rotateX = useSpring(useTransform(y, [-100, 100], [30, -30]), { stiffness: 100, damping: 30 });
    const rotateY = useSpring(useTransform(x, [-100, 100], [-30, 30]), { stiffness: 100, damping: 30 });

    function handleMouse(event: React.MouseEvent) {
        const rect = event.currentTarget.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        x.set(event.clientX - centerX);
        y.set(event.clientY - centerY);
    }

    function handleMouseLeave() {
        x.set(0);
        y.set(0);
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onMouseMove={handleMouse}
            onMouseLeave={handleMouseLeave}
            style={{ perspective: 1000 }}
            className="relative flex h-[420px] w-full items-end p-6"
        >
            {/* Base Layer */}
            <motion.div
                style={{ rotateX, rotateY }}
                className="absolute inset-0 rounded-[2.5rem] bg-white shadow-xl transition-shadow duration-500 hover:shadow-2xl"
            />

            {/* Elevated Image Layer */}
            <motion.div
                style={{
                    rotateX,
                    rotateY,
                    z: 50,
                }}
                className="absolute inset-x-6 top-6 h-56 transition-transform hover:scale-105"
            >
                <img
                    src={product.image}
                    alt={product.title}
                    className="h-full w-full rounded-3xl object-cover shadow-2xl"
                />
            </motion.div>

            {/* Content Layer */}
            <div className="relative z-[60] w-full pt-4">
                <div className="mb-4">
                    <h3 className="font-display text-heading text-gray-900 line-clamp-1">
                        {product.title}
                    </h3>
                    <p className="font-sans text-body-sm text-gray-500">
                        Premium Deal via {product.store}
                    </p>
                </div>

                <div className="flex items-center justify-between">
                    <span className="font-accent text-price text-primary">
                        ₹{product.price}
                    </span>

                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="flex items-center gap-2 rounded-2xl bg-gray-900 px-6 py-3 text-sm font-black text-white shadow-xl transition-all hover:bg-black"
                    >
                        BUY NOW
                        <ShoppingCart className="h-4 w-4" />
                    </motion.button>
                </div>
            </div>
        </motion.div>
    );
};
