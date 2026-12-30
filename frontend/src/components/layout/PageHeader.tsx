import type { ReactNode } from 'react';
import { BackButton } from '../ui/BackButton';
import { cn } from '../../utils/cn';

interface PageHeaderProps {
    title: string;
    description?: string;
    backTo?: string;
    backLabel?: string;
    breadcrumb?: ReactNode;
    /** Etiquetas de estado en su propia zona, arriba del título. */
    status?: ReactNode;
    meta?: ReactNode;
    actions?: ReactNode;
    className?: string;
}

export function PageHeader({
    title,
    description,
    backTo,
    backLabel,
    breadcrumb,
    status,
    meta,
    actions,
    className,
}: PageHeaderProps) {
    return (
        <header className={cn('flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between', className)}>
            <div className="min-w-0 flex-1">
                {(backTo || breadcrumb) && (
                    <div className={cn('mb-3 flex flex-wrap items-center gap-2', backTo && '-ml-2')}>
                        {backTo && <BackButton to={backTo} label={backLabel} />}
                        {breadcrumb && <div className="min-w-0">{breadcrumb}</div>}
                    </div>
                )}
                {status && (
                    <div className="mb-2 flex flex-wrap items-center gap-2">{status}</div>
                )}
                <h1 className="type-page-title">{title}</h1>
                {description && (
                    <p className="type-body mt-1.5 max-w-prose text-text-muted">{description}</p>
                )}
                {meta && <div className="mt-1.5 flex flex-wrap items-center gap-2">{meta}</div>}
            </div>
            {actions && (
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
                    {actions}
                </div>
            )}
        </header>
    );
}
