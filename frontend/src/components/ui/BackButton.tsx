import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import { cn } from '../../utils/cn';

interface BackButtonProps {
    to: string;
    label?: string;
    className?: string;
}

export function BackButton({ to, label = 'Volver', className }: BackButtonProps) {
    return (
        <Link
            to={to}
            aria-label={label}
            title={label}
            className={cn(
                'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md',
                'text-text-muted transition-colors hover:bg-bg-surface-secondary hover:text-text-default',
                'focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary',
                className,
            )}
        >
            <Icon name="arrowLeft" className="h-5 w-5" />
        </Link>
    );
}
