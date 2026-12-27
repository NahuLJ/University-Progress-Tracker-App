import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

const PADDING: Record<CardPadding, string> = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
};

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
    title?: string;
    subtitle?: string;
    padding?: CardPadding;
    interactive?: boolean;
}

export function Card({
    children,
    className,
    title,
    subtitle,
    padding = 'md',
    interactive,
    onClick,
    onKeyDown,
    role,
    tabIndex,
    ...props
}: CardProps) {
    const clickable = interactive ?? Boolean(onClick);
    const structured = Boolean(title || subtitle);

    return (
        <div
            className={cn(
                'card flex flex-col',
                className,
                clickable &&
                    'cursor-pointer transition-colors hover:bg-bg-surface-secondary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
            )}
            role={role ?? (clickable ? 'button' : undefined)}
            tabIndex={tabIndex ?? (clickable ? 0 : undefined)}
            onClick={onClick}
            onKeyDown={(e) => {
                onKeyDown?.(e);
                if (!clickable || e.defaultPrevented) return;
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.currentTarget.click();
                }
            }}
            {...props}
        >
            {structured ? (
                <>
                    <CardHeader title={title} subtitle={subtitle} />
                    <CardBody padding={padding}>{children}</CardBody>
                </>
            ) : padding === 'none' ? (
                children
            ) : (
                <div className={cn('flex-1', PADDING[padding])}>{children}</div>
            )}
        </div>
    );
}

interface CardHeaderProps {
    title?: string;
    subtitle?: string;
    action?: ReactNode;
    children?: ReactNode;
    className?: string;
}

export function CardHeader({ title, subtitle, action, children, className }: CardHeaderProps) {
    return (
        <div className={cn('flex items-start justify-between gap-3 border-b border-hairline px-5 py-4', className)}>
            {children ?? (
                <div className="min-w-0">
                    {title && <h3 className="type-card-title">{title}</h3>}
                    {subtitle && <p className="mt-1 text-xs text-text-muted">{subtitle}</p>}
                </div>
            )}
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}

interface CardBodyProps {
    children: ReactNode;
    padding?: CardPadding;
    className?: string;
}

export function CardBody({ children, padding = 'md', className }: CardBodyProps) {
    return <div className={cn('flex-1', PADDING[padding], className)}>{children}</div>;
}

interface CardFooterProps {
    children: ReactNode;
    className?: string;
}

export function CardFooter({ children, className }: CardFooterProps) {
    return (
        <div className={cn('flex items-center gap-2 border-t border-hairline px-5 py-3', className)}>
            {children}
        </div>
    );
}
