import { cn } from '../../utils/cn';

interface SegmentedControlProps<T extends string> {
    value: T;
    onChange: (value: T) => void;
    options: { value: T; label: string }[];
    ariaLabel: string;
    className?: string;
}

export function SegmentedControl<T extends string>({
    value,
    onChange,
    options,
    ariaLabel,
    className,
}: SegmentedControlProps<T>) {
    return (
        <div
            role="tablist"
            aria-label={ariaLabel}
            className={cn(
                'inline-flex rounded-md border border-hairline bg-bg-surface-secondary p-0.5',
                className,
            )}
        >
            {options.map((option) => {
                const activo = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="tab"
                        aria-selected={activo}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'rounded px-3 py-1.5 text-xs font-medium transition-colors',
                            activo
                                ? 'bg-accent-primary text-accent-foreground'
                                : 'text-text-muted hover:text-text-default',
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
