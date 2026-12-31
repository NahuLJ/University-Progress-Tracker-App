import type { ReactElement } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE } from '../../lib/motion';

export function FieldError({
    id,
    message,
    className,
}: {
    id: string;
    message?: string;
    className?: string;
}): ReactElement {
    return (
        <AnimatePresence initial={false}>
            {message ? (
                <motion.p
                    id={id}
                    role="alert"
                    initial={{ opacity: 0, y: -4, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -4, height: 0 }}
                    transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE }}
                    className={`${className ?? 'mt-1'} overflow-hidden text-xs text-status-danger`}
                >
                    {message}
                </motion.p>
            ) : null}
        </AnimatePresence>
    );
}
