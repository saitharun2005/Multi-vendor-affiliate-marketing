import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { ShoppingCart, Share2, Heart, Sparkles } from 'lucide-react';
import type { Deal } from '../../types';

interface HeroDealCardProps {
    deal: Deal;
}

export const HeroDealCard: React.FC<HeroDealCardProps> = ({ deal }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({
        target: containerRef,
        offset: ["start end", "end start"]
    });

    // Parallax transformations
    const yImage = useTransform(scrollYProgress, [0, 1], [-50, 50]);
    const scaleImage = useTransform(scrollYProgress, [0, 0.5, 1], [1, 1.1, 1]);

    // Spring physics for smooth hover
    const springConfig = { damping: 20, stiffness: 300 };
    const hoverScale = useSpring(1, springConfig);
    const hoverY = useSpring(0, springConfig);

    const discount = deal.price ? 15 : 0; // Simulated logic if not in DB

    return (
        <motion.div
            ref={containerRef}
            style={{ scale: hoverScale, y: hoverY }}
            onHoverStart={() => {
                hoverScale.set(1.02);
                hoverY.set(-10);
            }}
            onHoverEnd={() => {
                hoverScale.set(1);
                hoverY.set(0);
            }}
            className="group relative w-full h-[450px] rounded-[32px] overflow-hidden glass-v2 border-2 border-white/50 shadow-2xl"
        >
            {/* Parallax Image Background */}
            <motion.div
                style={{ y: yImage, scale: scaleImage }}
                className="absolute inset-0 z-0"
            >
                <img
                    src={deal.image_url}
                    alt={deal.title}
                    className="w-full h-[120%] object-cover brightness-95 transition-all duration-700 group-hover:brightness-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            </motion.div>

            {/* Pulsing Savings Badge */}
            <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-6 left-6 z-20 px-4 py-2 rounded-full bg-primary/90 backdrop-blur-md text-white font-bold text-sm shadow-lg flex items-center gap-2"
            >
                <Sparkles className="w-4 h-4" />
                {discount}% SAVINGS
            </motion.div>

            {/* Floating Action Buttons (Reveal on Hover) */}
            <div className="absolute top-6 right-6 z-20 flex flex-col gap-3 translate-x-12 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-500">
                <ActionButton icon={Heart} label="Save" color="text-rose-500" />
                <ActionButton icon={Share2} label="Share" color="text-blue-500" />
            </div>

            {/* Content Overlay */}
            <div className="absolute inset-x-0 bottom-0 z-10 p-8 pt-20">
                <div className="glass-v2-panel p-6 rounded-2xl relative overflow-hidden group/panel">
                    {/* Holographic Accent Overlay */}
                    <div className="absolute inset-0 holo-hover pointer-events-none opacity-0 group-hover/panel:opacity-100" />

                    <div className="flex justify-between items-end gap-4 relative z-10">
                        <div className="flex-1">
                            <h3 className="text-2xl font-bold text-gray-900 leading-tight mb-2 truncate-2-lines">
                                {deal.title}
                            </h3>
                            <div className="flex items-center gap-3">
                                <span className="text-3xl font-black text-primary">₹{deal.price}</span>
                                <span className="text-sm font-medium text-gray-400 line-through">₹{Number(deal.price) + 500}</span>
                            </div>
                        </div>

                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gray-900 text-white font-bold hover:bg-primary transition-colors shadow-xl group/btn"
                        >
                            Get Deal
                            <ShoppingCart className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                        </motion.button>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
                            Verified by {deal.username || 'Community'}
                        </span>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

const ActionButton = ({ icon: Icon, label, color }: any) => (
    <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className={`w-12 h-12 rounded-full bg-white/90 backdrop-blur-xl shadow-lg flex items-center justify-center ${color} hover:bg-white transition-colors`}
        aria-label={label}
    >
        <Icon className="w-5 h-5" />
    </motion.button>
);
