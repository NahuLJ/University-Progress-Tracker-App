import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../utils/cn';
import { MOTION_SPRING } from '../../lib/motion';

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
    const indicatorId = useId();

    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={cn(
                'inline-flex max-w-full flex-wrap rounded-md border border-hairline bg-bg-surface-secondary p-0.5',
                className,
            )}
        >
            {options.map((option) => {
                const activo = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={activo}
                        onClick={() => onChange(option.value)}
                        onKeyDown={(event) => {
                            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                            event.preventDefault();
                            const index = options.findIndex((item) => item.value === option.value);
                            const direction = event.key === 'ArrowRight' ? 1 : -1;
                            const siguiente = (index + direction + options.length) % options.length;
                            const siguienteElemento = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[siguiente];
                            onChange(options[siguiente].value);
                            siguienteElemento?.focus();
                        }}
                        className={cn(
                            'relative inline-flex min-h-11 items-center justify-center overflow-hidden whitespace-nowrap rounded px-3 text-xs font-medium transition-colors sm:min-h-10',
                            'focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                            activo
                                ? 'text-accent-foreground'
                                : 'text-text-muted hover:text-text-default',
                        )}
                    >
                        {activo && (
                            <motion.span
                                aria-hidden="true"
                                layoutId={`segmented-${indicatorId}`}
                                className="absolute inset-0 rounded bg-accent-primary"
                                transition={MOTION_SPRING}
                            />
                        )}
                        <span className="relative z-10">{option.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
