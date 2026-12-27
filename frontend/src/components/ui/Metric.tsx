import { cn } from '../../utils/cn';

interface MetricProps {
    label: string;
    value: string;
    hint?: string;
    className?: string;
    valueClassName?: string;
}

export function Metric({ label, value, hint, className, valueClassName }: MetricProps) {
    return (
        <div className={cn('min-w-0', className)}>
            <dt className="label">{label}</dt>
            <dd
                className={cn(
                    'mt-1 font-mono text-xl font-semibold leading-none text-text-default tabular-nums',
                    valueClassName,
                )}
            >
                {value}
            </dd>
            {hint && <p className="mt-1 text-xs text-text-muted">{hint}</p>}
        </div>
    );
}
