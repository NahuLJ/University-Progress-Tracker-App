import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../utils/cn';
import { MOTION_SPRING } from '../../lib/motion';

export interface TabItem<T extends string> {
    key: T;
    label: string;
    count?: number;
}

interface TabsProps<T extends string> {
    tabs: TabItem<T>[];
    active: T;
    onChange: (key: T) => void;
    ariaLabel: string;
    className?: string;
}

export function Tabs<T extends string>({ tabs, active, onChange, ariaLabel, className }: TabsProps<T>) {
    const tabKeys = tabs.map((tab) => tab.key);
    const indicatorId = useId();

    return (
        <div className={cn('overflow-x-auto border-b border-hairline', className)}>
            <div
                role="tablist"
                aria-label={ariaLabel}
                className="flex min-w-full gap-2"
            >
                {tabs.map((tab) => {
                    const activo = tab.key === active;

                    return (
                        <button
                            key={tab.key}
                            type="button"
                            role="tab"
                            aria-selected={activo}
                            aria-controls={`tab-panel-${tab.key}`}
                            onClick={() => onChange(tab.key)}
                            tabIndex={activo ? 0 : -1}
                            className={cn(
                                'flex flex-col h-11 min-w-[8.5rem] flex-1 shrink-0 rounded-md relative overflow-hidden focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                                activo
                                    ? 'text-accent-text bg-bg-surface'
                                    : 'border-transparent text-text-muted hover:text-text-default',
                            )}
                        >
                            {activo && (
                                <motion.span
                                    aria-hidden="true"
                                    layoutId={indicatorId}
                                    className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-accent-primary"
                                    transition={MOTION_SPRING}
                                />
                            )}
                            <div className="flex items-center justify-between w-full gap-2 px-2 pb-1">
                                <span className="text-sm text-text-muted whitespace-nowrap">{tab.label}</span>
                                {tab.count !== undefined && (
                                    <span className="shrink-0 text-xs text-bg-page rounded-full bg-accent-primary px-1.5 py-0.5">
                                        {tab.count}
                                    </span>
                                )}
                            </div>
                        </button>
                    );
                })}

                {/* Flechas de navegación para cambiar de pestaña cuándo hay muchas tabs */}
                {tabs.length > 4 && (
                    <div className="flex items-center gap-2 w-full">
                        <button
                            type="button"
                            aria-label="Pestaña anterior"
                            onClick={() => onChange(tabKeys[tabKeys.length - 1])}
                            className="flex-1 rounded-lg bg-bg-surface hover:bg-bg-surface-secondary"
                        >
                            <span className="sr-only">Pestaña anterior</span>
                            <svg
                                className="h-4 w-4"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                            >
                                <path d="M5 12l5 5 5-5" stroke="currentColor" strokeWidth={2} />
                            </svg>
                        </button>
                        <button
                            type="button"
                            aria-label="Pestaña siguiente"
                            onClick={() => onChange(tabKeys[0])}
                            className="flex-1 rounded-lg bg-bg-surface hover:bg-bg-surface-secondary"
                        >
                            <span className="sr-only">Pestaña siguiente</span>
                            <svg
                                className="h-4 w-4"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                            >
                                <path d="M15 8l-5 5-5-5" stroke="currentColor" strokeWidth={2} />
                            </svg>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}