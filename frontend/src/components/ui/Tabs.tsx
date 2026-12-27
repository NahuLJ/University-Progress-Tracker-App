import { useRef } from 'react';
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
    const botonesRef = useRef<(HTMLButtonElement | null)[]>([]);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        let nextIndex: number | null = null;

        switch (event.key) {
            case 'ArrowRight':
            case 'ArrowDown':
                nextIndex = (index + 1) % tabs.length;
                break;
            case 'ArrowLeft':
            case 'ArrowUp':
                nextIndex = (index - 1 + tabs.length) % tabs.length;
                break;
            case 'Home':
                nextIndex = 0;
                break;
            case 'End':
                nextIndex = tabs.length - 1;
                break;
        }

        if (nextIndex === null) return;

        event.preventDefault();
        onChange(tabs[nextIndex].key);
        botonesRef.current[nextIndex]?.focus();
    };

    return (
        <div
            role="tablist"
            aria-label={ariaLabel}
            className={cn('flex gap-2 border-b border-hairline', className)}
        >
            {tabs.map((tab, index) => {
                const activo = tab.key === active;
                return (
                    <button
                        key={tab.key}
                        ref={(el) => {
                            botonesRef.current[index] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={activo}
                        tabIndex={activo ? 0 : -1}
                        onClick={() => onChange(tab.key)}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        className={cn(
                            'px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px rounded-t-sm',
                            'focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary',
                            activo
                                ? 'border-accent-primary text-accent-primary'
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
