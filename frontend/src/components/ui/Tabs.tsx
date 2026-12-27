import { cn } from '../../utils/cn';

export interface TabItem<T extends string> {
    key: T;
    label: string;
}

interface TabsProps<T extends string> {
    tabs: TabItem<T>[];
    active: T;
    onChange: (key: T) => void;
    ariaLabel: string;
    className?: string;
}

export function Tabs<T extends string>({ tabs, active, onChange, ariaLabel, className }: TabsProps<T>) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={cn('flex gap-2 border-b border-hairline', className)}
        >
            {tabs.map((tab) => {
                const activo = tab.key === active;
                return (
                    <button
                        key={tab.key}
                        type="button"
                        aria-pressed={activo}
                        onClick={() => onChange(tab.key)}
                        className={cn(
                            'px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px rounded-t-sm',
                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text',
                            activo
                                ? 'border-accent-primary text-accent-text'
                                : 'border-transparent text-text-muted hover:text-text-default',
                        )}
                    >
                        {tab.label}
                    </button>
                );
            })}
        </div>
    );
}
