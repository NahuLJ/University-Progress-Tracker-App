import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE } from '../../lib/motion';

export function ViewTransition({
    children,
    viewKey,
    order,
    className,
}: {
    children: ReactNode;
    viewKey: string;
    order?: readonly string[];
    className?: string;
}): ReactElement {
    const previousKeyRef = useRef(viewKey);
    let direction = 1;

    if (order) {
        const previousIndex = order.indexOf(previousKeyRef.current);
        const nextIndex = order.indexOf(viewKey);
        if (previousIndex !== -1 && nextIndex !== -1 && previousIndex !== nextIndex) {
            direction = nextIndex > previousIndex ? 1 : -1;
        }
    }

    useEffect(() => {
        previousKeyRef.current = viewKey;
    }, [viewKey]);

    return (
        <AnimatePresence mode="wait" initial={false}>
            <motion.div
                key={viewKey}
                initial={{ opacity: 0, x: 6 * direction }}
                animate={{ opacity: 1, x: 0, transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE } }}
                exit={{ opacity: 0, x: -4 * direction, transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE } }}
                className={className}
            >
                {children}
            </motion.div>
        </AnimatePresence>
    );
}
