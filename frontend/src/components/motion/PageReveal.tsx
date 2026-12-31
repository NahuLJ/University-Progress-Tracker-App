import type { ReactElement, ReactNode } from 'react';
import { motion } from 'motion/react';
import { pageVariants } from '../../lib/motion';

export function PageReveal({ children, className }: { children: ReactNode; className?: string }): ReactElement {
    return (
        <motion.div variants={pageVariants} initial="hidden" animate="visible" className={className}>
            {children}
        </motion.div>
    );
}
