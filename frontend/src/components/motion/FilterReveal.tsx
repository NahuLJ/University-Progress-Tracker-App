import { useEffect } from 'react';
import type { Key, ReactElement, ReactNode } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE } from '../../lib/motion';

export function FilterReveal({
    children,
    className,
    triggerKey,
}: {
    children: ReactNode;
    className?: string;
    triggerKey: Key;
}): ReactElement {
    const controls = useAnimationControls();

    useEffect(() => {
        controls.start(
            { opacity: [0, 1], y: [5, 0] },
            { duration: MOTION_DURATION.fast, ease: MOTION_EASE },
        );
    }, [triggerKey, controls]);

    return (
        <motion.div animate={controls} className={className}>
            {children}
        </motion.div>
    );
}
