import type { ReactElement, ReactNode } from 'react';
import { motion } from 'motion/react';
import { sectionVariants } from '../../lib/motion';

export function RevealSection({ children, className }: { children: ReactNode; className?: string }): ReactElement {
    return (
        <motion.div variants={sectionVariants} className={className}>
            {children}
        </motion.div>
    );
}
