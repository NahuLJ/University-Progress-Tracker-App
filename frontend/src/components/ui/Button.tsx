import { cn } from '../../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    loading?: boolean;
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'warning' | 'success';
    size?: 'sm' | 'md' | 'lg';
}

export function Button({
    children,
    loading = false,
    variant = 'primary',
    size = 'md',
    disabled,
    type = 'button',
    className,
    ...props
}: ButtonProps) {
    const variants = {
        primary: 'bg-accent-primary text-accent-foreground hover:bg-accent-hover',
        secondary: 'bg-bg-surface-secondary text-text-default border border-hairline hover:border-text-muted/50',
        outline: 'bg-transparent border border-hairline text-text-subtle hover:text-text-default hover:border-text-muted/50',
        ghost: 'bg-transparent text-text-subtle hover:text-text-default hover:bg-bg-surface-secondary',
        danger: 'bg-transparent border border-hairline text-text-subtle hover:text-status-danger hover:border-status-danger/50',
        warning: 'bg-transparent border border-hairline text-text-subtle hover:text-status-warning hover:border-status-warning/50',
        success: 'bg-transparent border border-hairline text-text-subtle hover:text-status-success hover:border-status-success/50',
    };

    const sizes = {
        sm: 'min-h-10 px-3 text-[13px] sm:min-h-0 sm:h-8 sm:px-2.5',
        md: 'min-h-11 px-4 text-sm sm:min-h-0 sm:h-9 sm:px-3.5',
        lg: 'h-11 px-4 text-sm',
    };

    return (
        <button
            className={cn(
                'inline-flex items-center justify-center gap-2 font-medium rounded-control',
                'transition-[background-color,border-color,color,opacity] duration-150',
                'focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                'disabled:opacity-40 disabled:cursor-not-allowed',
                variants[variant],
                sizes[size],
                className,
            )}
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            {...props}
        >
            {loading && (
                <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
            )}
            {children}
        </button>
    );
}
