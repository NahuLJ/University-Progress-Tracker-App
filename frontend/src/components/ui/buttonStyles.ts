import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'warning' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
    primary: 'bg-accent-primary text-accent-foreground hover:bg-accent-hover',
    secondary: 'bg-bg-surface-secondary text-text-default border border-hairline hover:border-text-muted/50',
    outline: 'bg-transparent border border-hairline text-text-subtle hover:text-text-default hover:border-text-muted/50',
    ghost: 'bg-transparent text-text-subtle hover:text-text-default hover:bg-bg-surface-secondary',
    danger: 'bg-transparent border border-hairline text-text-subtle hover:text-status-danger hover:border-status-danger/50',
    warning: 'bg-transparent border border-hairline text-text-subtle hover:text-status-warning hover:border-status-warning/50',
    success: 'bg-transparent border border-hairline text-text-subtle hover:text-status-success hover:border-status-success/50',
};

const SIZES: Record<ButtonSize, string> = {
    sm: 'min-h-10 px-3 text-[13px] sm:min-h-0 sm:h-8 sm:px-2.5',
    md: 'min-h-11 px-4 text-sm sm:min-h-0 sm:h-9 sm:px-3.5',
    lg: 'h-11 px-4 text-sm',
};

export function buttonClassName(
    variant: ButtonVariant = 'primary',
    size: ButtonSize = 'md',
    className?: string,
) {
    return cn(
        'inline-flex items-center justify-center gap-2 font-medium rounded-control',
        'transition-[background-color,border-color,color,opacity] duration-150',
        'focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        VARIANTS[variant],
        SIZES[size],
        className,
    );
}
