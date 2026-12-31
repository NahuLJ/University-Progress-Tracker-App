import type { ReactElement } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../utils/cn';
import { MOTION_DURATION, MOTION_EASE } from '../../lib/motion';

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
    checked: boolean;
    className?: string;
}

export function Checkbox({
    checked,
    className,
    disabled,
    ...props
}: CheckboxProps): ReactElement {
    return (
        <span
            className={cn(
                'relative inline-flex shrink-0 items-center justify-center',
                className,
            )}
        >
            <input
                {...props}
                type="checkbox"
                checked={checked}
                disabled={disabled}
                className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
            <motion.span
                aria-hidden="true"
                key={checked ? 'checked' : 'unchecked'}
                initial={{ scale: 0.88 }}
                animate={{ scale: 1 }}
                whileTap={{ scale: 0.92 }}
                transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE }}
                className={cn(
                    'pointer-events-none flex h-5 w-5 items-center justify-center rounded border transition-colors',
                    checked
                        ? 'border-status-success bg-status-success text-bg-page'
                        : 'border-text-muted/60 bg-transparent text-transparent',
                    'peer-focus-visible:ring-2 peer-focus-visible:ring-accent-text peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-bg-surface',
                    disabled && 'opacity-60',
                )}
            >
                <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <motion.path
                        d="M5 13l4 4L19 7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={3}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={false}
                        animate={{
                            pathLength: checked ? 1 : 0,
                            opacity: checked ? 1 : 0,
                        }}
                        transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE }}
                    />
                </svg>
            </motion.span>
        </span>
    );
}
