import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
    title?: string;
    subtitle?: string;
}

export function Card({
    children,
    className,
    title,
    subtitle,
    onClick,
    onKeyDown,
    role,
    tabIndex,
    ...props
}: CardProps) {
    const interactive = Boolean(onClick);

    return (
        <div
            className={cn(
                'card flex flex-col',
                className,
                interactive &&
                    'cursor-pointer hover:bg-bg-surface-secondary transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary',
            )}
            role={role ?? (interactive ? 'button' : undefined)}
            tabIndex={tabIndex ?? (interactive ? 0 : undefined)}
            onClick={onClick}
            onKeyDown={(e) => {
                onKeyDown?.(e);
                if (!interactive || e.defaultPrevented) return;
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.currentTarget.click();
                }
            }}
            {...props}
        >
            {(title || subtitle) && (
                <div className="px-4 py-3 border-b border-hairline">
                    {title && <h3 className="text-sm font-semibold text-text-default">{title}</h3>}
                    {subtitle && <p className="text-xs text-text-muted mt-1">{subtitle}</p>}
                </div>
            )}
            <div className="p-4 flex-1">{children}</div>
        </div>
    );
}
