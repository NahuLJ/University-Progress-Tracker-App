import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { cn } from '../../utils/cn';

export interface DropdownMenuItem {
    label: string;
    onSelect: () => void;
    icon?: IconName;
    variant?: 'default' | 'danger';
    disabled?: boolean;
}

interface DropdownMenuProps {
    items: DropdownMenuItem[];
    /** Nombre accesible del disparador y del menú. */
    label: string;
    /** Icono del disparador cuando no se pasa triggerContent. */
    icon?: IconName;
    /** Contenido propio del disparador (por ejemplo, icono + texto). */
    triggerContent?: ReactNode;
    align?: 'left' | 'right';
    className?: string;
    triggerClassName?: string;
}

export function DropdownMenu({
    items,
    label,
    icon = 'more',
    triggerContent,
    align = 'right',
    className,
    triggerClassName,
}: DropdownMenuProps) {
    const [open, setOpen] = useState(false);
    const menuId = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const enfocables = () =>
        itemRefs.current.filter((el): el is HTMLButtonElement => Boolean(el) && !el?.disabled);

    const cerrar = (devolverFoco = false) => {
        setOpen(false);
        if (devolverFoco) triggerRef.current?.focus();
    };

    useEffect(() => {
        if (!open) return;

        const alClicExterno = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', alClicExterno);
        enfocables()[0]?.focus();

        return () => document.removeEventListener('mousedown', alClicExterno);
    }, [open]);

    const moverFoco = (direccion: 1 | -1) => {
        const items = enfocables();
        if (items.length === 0) return;
        const actual = items.indexOf(document.activeElement as HTMLButtonElement);
        const siguiente = actual === -1 ? (direccion === 1 ? 0 : items.length - 1) : (actual + direccion + items.length) % items.length;
        items[siguiente]?.focus();
    };

    const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                moverFoco(1);
                break;
            case 'ArrowUp':
                event.preventDefault();
                moverFoco(-1);
                break;
            case 'Home':
                event.preventDefault();
                enfocables()[0]?.focus();
                break;
            case 'End': {
                event.preventDefault();
                const items = enfocables();
                items[items.length - 1]?.focus();
                break;
            }
            case 'Escape':
                event.preventDefault();
                cerrar(true);
                break;
            case 'Tab':
                setOpen(false);
                break;
        }
    };

    return (
        <div ref={containerRef} className={cn('relative inline-flex', className)}>
            <button
                ref={triggerRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                aria-label={label}
                title={label}
                onClick={() => setOpen((v) => !v)}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                        event.preventDefault();
                        setOpen(true);
                    }
                }}
                className={cn(
                    'inline-flex items-center justify-center gap-2 rounded-control text-text-subtle transition-colors',
                    'hover:bg-bg-surface-secondary hover:text-text-default',
                    'focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                    triggerContent
                        ? 'min-h-11 border border-hairline px-3 text-sm sm:min-h-0 sm:h-9'
                        : 'h-10 w-10 sm:h-9 sm:w-9',
                    open && 'bg-bg-surface-secondary text-text-default',
                    triggerClassName,
                )}
            >
                {triggerContent ?? <Icon name={icon} className="h-4 w-4" />}
            </button>

            {open && (
                <div
                    id={menuId}
                    role="menu"
                    aria-label={label}
                    onKeyDown={handleMenuKeyDown}
                    className={cn(
                        'absolute top-full z-50 mt-1 min-w-[11rem] rounded-card border border-hairline bg-bg-surface p-1.5 shadow-lg shadow-black/30',
                        align === 'right' ? 'right-0' : 'left-0',
                    )}
                >
                    {items.map((item, index) => (
                        <button
                            key={item.label}
                            ref={(el) => {
                                itemRefs.current[index] = el;
                            }}
                            type="button"
                            role="menuitem"
                            tabIndex={-1}
                            disabled={item.disabled}
                            onClick={() => {
                                cerrar(true);
                                item.onSelect();
                            }}
                            className={cn(
                                'flex w-full items-center gap-2 rounded-control px-2.5 py-2 text-left text-sm transition-colors',
                                'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text',
                                item.variant === 'danger'
                                    ? 'text-status-danger hover:bg-status-danger/10'
                                    : 'text-text-default hover:bg-bg-surface-secondary',
                                item.disabled && 'pointer-events-none opacity-40',
                            )}
                        >
                            {item.icon && <Icon name={item.icon} className="h-4 w-4 shrink-0" />}
                            <span className="flex-1 truncate">{item.label}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
