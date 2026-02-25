import React, { useState, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const Ripple: React.FC = () => {
    const [ripples, setRipples] = useState<{ x: number, y: number, id: number }[]>([]);

    const addRipple = (e: React.MouseEvent | React.TouchEvent) => {
        const container = e.currentTarget.getBoundingClientRect();
        const x = ('clientX' in e ? e.clientX : e.touches[0].clientX) - container.left;
        const y = ('clientY' in e ? e.clientY : e.touches[0].clientY) - container.top;

        setRipples(prev => [...prev, { x, y, id: Date.now() }]);
    };

    useLayoutEffect(() => {
        if (ripples.length > 0) {
            const timer = setTimeout(() => {
                setRipples(prev => prev.slice(1));
            }, 600);
            return () => clearTimeout(timer);
        }
    }, [ripples]);

    return (
        <div
            className="absolute inset-0 overflow-hidden pointer-events-auto"
            onMouseDown={addRipple}
        >
            <AnimatePresence>
                {ripples.map(ripple => (
                    <motion.span
                        key={ripple.id}
                        initial={{ scale: 0, opacity: 0.5 }}
                        animate={{ scale: 4, opacity: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                        style={{
                            position: 'absolute',
                            left: ripple.x,
                            top: ripple.y,
                            width: 100,
                            height: 100,
                            marginLeft: -50,
                            marginTop: -50,
                            borderRadius: '50%',
                            backgroundColor: 'rgba(255, 255, 255, 0.3)',
                            pointerEvents: 'none',
                        }}
                    />
                ))}
            </AnimatePresence>
        </div>
    );
};
