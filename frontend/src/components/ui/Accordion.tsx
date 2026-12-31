import { forwardRef, useState, useEffect, useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../utils/cn';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from '../../lib/motion';

interface AccordionProps {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
    className?: string;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

export const Accordion = forwardRef<HTMLDivElement, AccordionProps>(
    ({ title, children, defaultOpen = false, className, open, onOpenChange }, ref) => {
        const [isOpen, setIsOpen] = useState(defaultOpen);
        const contentId = useId();

        useEffect(() => {
            if (open !== undefined) {
                setIsOpen(open);
            }
        }, [open]);

        const handleToggle = () => {
            const newOpen = !isOpen;
            setIsOpen(newOpen);
            onOpenChange?.(newOpen);
        };

        return (
            <div
                ref={ref}
                className={cn(
                    'border border-hairline rounded-card overflow-hidden bg-bg-surface',
                    '[&:has(>button:focus-visible)]:ring-2 [&:has(>button:focus-visible)]:ring-accent-text [&:has(>button:focus-visible)]:ring-offset-2 [&:has(>button:focus-visible)]:ring-offset-bg-page',
                    className,
                )}
            >
                <button
                    type="button"
                    onClick={handleToggle}
                    className={cn(
                        'w-full px-4 py-3 border-b border-hairline',
                        'flex items-center justify-between',
                        'hover:bg-bg-surface-secondary transition-colors',
                        'focus:outline-none',
                    )}
                    aria-expanded={isOpen}
                    aria-controls={contentId}
                >
                    <span className="text-sm font-semibold text-text-default">{title}</span>
                    <motion.svg
                        className="w-5 h-5 text-text-muted"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={MOTION_SPRING}
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </motion.svg>
                </button>
                <motion.div
                    id={contentId}
                    aria-hidden={isOpen ? undefined : true}
                    inert={isOpen ? undefined : true}
                    initial={false}
                    animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
                    transition={{ duration: MOTION_DURATION.slow, ease: MOTION_EASE }}
                    style={{ overflow: 'hidden' }}
                >
                    <div className="min-h-0 overflow-hidden">
                        <div className="p-4">{children}</div>
                    </div>
                </motion.div>
            </div>
        );
    },
);

Accordion.displayName = 'Accordion';
