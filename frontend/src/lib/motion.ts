import type { Variants } from 'motion/react';

export const MOTION_DURATION = { fast: 0.24, base: 0.38, exit: 0.24, slow: 0.5 } as const;
export const MOTION_EASE = [0.22, 0.61, 0.36, 1] as const;
export const MOTION_SPRING = { type: 'spring', stiffness: 280, damping: 32, mass: 0.9 } as const;

export const pageVariants: Variants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: MOTION_DURATION.base,
            ease: MOTION_EASE,
            staggerChildren: 0.06,
            delayChildren: 0.03,
        },
    },
};

export const sectionVariants: Variants = {
    hidden: { opacity: 0, y: 8 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE },
    },
};
