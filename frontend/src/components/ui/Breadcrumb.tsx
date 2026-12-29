import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import { cn } from '../../utils/cn';

export interface BreadcrumbItem {
    label: string;
    to?: string;
}

interface BreadcrumbProps {
    items: BreadcrumbItem[];
    className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
    return (
        <nav aria-label="Migas de pan" className={cn('text-xs text-text-muted', className)}>
            <ol className="flex flex-wrap items-center gap-1">
                {items.map((item, index) => {
                    const last = index === items.length - 1;
                    return (
                        <li key={`${item.label}-${index}`} className="flex items-center gap-1">
                            {index > 0 && (
                                <Icon name="chevronRight" className="h-3.5 w-3.5 text-text-muted/70" />
                            )}
                            {last || !item.to ? (
                                <span
                                    aria-current={last ? 'page' : undefined}
                                    className={last ? 'text-text-subtle' : undefined}
                                >
                                    {item.label}
                                </span>
                            ) : (
                                <Link
                                    to={item.to}
                                    className="rounded-sm transition-colors hover:text-text-default focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page"
                                >
                                    {item.label}
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
