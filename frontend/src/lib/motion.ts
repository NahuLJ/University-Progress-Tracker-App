import type { Variants } from 'motion/react';

export const MOTION_DURATION = { fast: 0.14, base: 0.22, exit: 0.16, slow: 0.3 } as const;
export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;
export const MOTION_SPRING = { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 } as const;

export const pageVariants: Variants = {
    hidden: { opacity: 0, y: 8 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: MOTION_DURATION.base,
            ease: MOTION_EASE,
            staggerChildren: 0.04,
            delayChildren: 0.02,
        },
    },
};

export const sectionVariants: Variants = {
    hidden: { opacity: 0, y: 6 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE },
    },
};
