import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Timer, AlertTriangle, ChevronRight } from 'lucide-react';
import type { Deal } from '../../types';

interface TimelineDealCardProps {
    deal: Deal;
}

export const TimelineDealCard: React.FC<TimelineDealCardProps> = ({ deal }) => {
    const [timeLeft, setTimeLeft] = useState(3600); // 1 hour dummy
    const [isExpired, setIsExpired] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    setIsExpired(true);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const progress = (timeLeft / 3600) * 100;
    const urgencyColor = timeLeft < 600 ? 'bg-red-500' : timeLeft < 1800 ? 'bg-amber-500' : 'bg-green-500';

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <motion.div
            layout
            className="relative w-full h-32 glass-v2 rounded-2xl overflow-hidden border border-white/30 flex items-center group cursor-pointer"
        >
            <AnimatePresence mode="wait">
                {!isExpired ? (
                    <motion.div
                        key="active"
                        initial={{ rotateX: 90 }}
                        animate={{ rotateX: 0 }}
                        exit={{ rotateX: -90 }}
                        className="flex w-full h-full items-center px-6 gap-6"
                    >
                        {/* Image Thumbnail */}
                        <div className="w-20 h-20 rounded-xl bg-white p-2 flex-shrink-0">
                            <img src={deal.image_url} alt={deal.title} className="w-full h-full object-contain" />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-bold text-gray-900 truncate">{deal.title}</h4>
                            <div className="flex items-center gap-3 mt-1">
                                <span className="text-lg font-black text-primary">₹{deal.price}</span>
                                <div className="flex items-center gap-1 text-xs font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-md">
                                    <Timer className="w-3 h-3" />
                                    {formatTime(timeLeft)}
                                </div>
                            </div>

                            {/* Progress Bar */}
                            <div className="mt-3 w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <motion.div
                                    initial={{ width: '100%' }}
                                    animate={{ width: `${progress}%` }}
                                    className={`h-full ${urgencyColor} transition-colors duration-500`}
                                />
                            </div>
                        </div>

                        <ChevronRight className="w-5 h-5 text-gray-300 group-hover:translate-x-1 transition-transform" />
                    </motion.div>
                ) : (
                    <motion.div
                        key="expired"
                        initial={{ rotateX: 90 }}
                        animate={{ rotateX: 0 }}
                        className="flex w-full h-full items-center justify-center bg-gray-900/10 backdrop-blur-md"
                    >
                        <div className="flex items-center gap-2 text-gray-500 font-bold">
                            <AlertTriangle className="w-5 h-5" />
                            DEAL EXPIRED
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};
