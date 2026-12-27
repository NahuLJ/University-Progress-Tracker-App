import type { HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { To } from 'react-router-dom';
import { cn } from '../../utils/cn';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

const PADDING: Record<CardPadding, string> = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
};

interface CardProps extends HTMLAttributes<HTMLElement> {
    children: ReactNode;
    title?: string;
    subtitle?: string;
    padding?: CardPadding;
    to?: To;
}

export function Card({
    children,
    className,
    title,
    subtitle,
    padding = 'md',
    to,
    ...props
}: CardProps) {
    const structured = Boolean(title || subtitle);

    const contenido = structured ? (
        <>
            <CardHeader title={title} subtitle={subtitle} />
            <CardBody padding={padding}>{children}</CardBody>
        </>
    ) : padding === 'none' ? (
        children
    ) : (
        <div className={cn('flex-1', PADDING[padding])}>{children}</div>
    );

    const clases = cn(
        'card flex flex-col',
        className,
        to &&
            'w-full cursor-pointer text-left no-underline text-text-default transition-colors hover:bg-bg-surface-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
    );

    if (to) {
        return (
            <Link to={to} className={clases} {...props}>
                {contenido}
            </Link>
        );
    }

    return <div className={clases} {...props}>{contenido}</div>;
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
