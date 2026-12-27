import { useRef } from 'react';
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
    const botonesRef = useRef<(HTMLButtonElement | null)[]>([]);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        let nextIndex: number | null = null;

        switch (event.key) {
            case 'ArrowRight':
            case 'ArrowDown':
                nextIndex = (index + 1) % options.length;
                break;
            case 'ArrowLeft':
            case 'ArrowUp':
                nextIndex = (index - 1 + options.length) % options.length;
                break;
            case 'Home':
                nextIndex = 0;
                break;
            case 'End':
                nextIndex = options.length - 1;
                break;
        }

        if (nextIndex === null) return;

        event.preventDefault();
        onChange(options[nextIndex].value);
        botonesRef.current[nextIndex]?.focus();
    };

    return (
        <div
            role="tablist"
            aria-label={ariaLabel}
            className={cn(
                'inline-flex max-w-full flex-wrap rounded-md border border-hairline bg-bg-surface-secondary p-0.5',
                className,
            )}
        >
            {options.map((option, index) => {
                const activo = option.value === value;
                return (
                    <button
                        key={option.value}
                        ref={(el) => {
                            botonesRef.current[index] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={activo}
                        tabIndex={activo ? 0 : -1}
                        onClick={() => onChange(option.value)}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        className={cn(
                            'inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded px-3 text-xs font-medium transition-colors sm:min-h-10',
                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text',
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
