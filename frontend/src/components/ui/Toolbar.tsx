import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { cn } from '../../utils/cn';

interface ToolbarProps {
    title?: ReactNode;
    subtitle?: ReactNode;
    actions?: ReactNode;
    children?: ReactNode;
    className?: string;
}

/**
 * Encabezado de panel de trabajo: título, controles y acciones en una zona
 * responsive. En móvil los controles se apilan; desde `sm` comparten fila y
 * envuelven si no entran.
 */
export function Toolbar({ title, subtitle, actions, children, className }: ToolbarProps) {
    return (
        <div
            className={cn(
                'flex flex-col gap-3 border-b border-hairline px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 sm:py-4',
                className,
            )}
        >
            {(title || subtitle) && (
                <div className="min-w-0">
                    {title && <h2 className="type-card-title">{title}</h2>}
                    {subtitle && <p className="mt-0.5 text-xs text-text-muted">{subtitle}</p>}
                </div>
            )}
            {(children || actions) && (
                <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    {children && (
                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                            {children}
                        </div>
                    )}
                    {actions && (
                        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">{actions}</div>
                    )}
                </div>
            )}
        </div>
    );
}

interface ToolbarSearchProps {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    ariaLabel: string;
    name: string;
    className?: string;
}

export function ToolbarSearch({
    value,
    onChange,
    placeholder,
    ariaLabel,
    name,
    className,
}: ToolbarSearchProps) {
    return (
        <div className={cn('relative min-w-0 flex-1 sm:max-w-xs', className)}>
            <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            />
            <input
                type="search"
                aria-label={ariaLabel}
                name={name}
                autoComplete="off"
                spellCheck={false}
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="input min-h-11 pl-10 text-ellipsis sm:min-h-10"
            />
        </div>
    );
}
