import { forwardRef, useState, useEffect, useId } from 'react';
import { cn } from '../../utils/cn';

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
                    <svg
                        className={cn('w-5 h-5 text-text-muted transition-transform', isOpen && 'rotate-180')}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </button>
                <div
                    id={contentId}
                    aria-hidden={isOpen ? undefined : true}
                    inert={isOpen ? undefined : true}
                    className={cn(
                        'grid transition-[grid-template-rows,opacity] duration-300',
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                    )}
                >
                    <div className="min-h-0 overflow-hidden">
                        <div className="p-4">{children}</div>
                    </div>
                </div>
            </div>
        );
    },
);

Accordion.displayName = 'Accordion';
