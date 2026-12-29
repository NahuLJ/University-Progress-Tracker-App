import { Icon, type IconName } from '../ui/Icon';
import { cn } from '../../utils/cn';

export interface EmptyStateProps {
    iconName: IconName;
    title: string;
    description: string;
    action?: React.ReactNode;
    className?: string;
    variant?: 'default' | 'compact';
}

export function EmptyState({ iconName, title, description, action, className, variant = 'default' }: EmptyStateProps) {
    return (
        <div className={cn('flex flex-col items-center', variant === 'compact' && 'px-2 py-6', variant === 'default' && 'px-4 py-12 text-center', className)}>
            <div className={cn('mb-3 inline-flex h-10 w-10 items-center justify-center rounded-control border border-hairline', variant === 'compact' && 'h-9 w-9', variant === 'default' && 'h-11 w-11 bg-bg-surface text-text-muted')}>
                <Icon name={iconName} className={cn('h-5 w-5', variant === 'compact' && 'h-4 w-4', variant === 'default' && 'h-5 w-5')} />
            </div>
            <h2 className={cn('text-base font-semibold text-text-default', variant === 'compact' && 'text-sm', variant === 'default' && 'text-base font-semibold')}>{title}</h2>
            <p className={cn('type-body mt-1.5 mb-6 max-w-prose text-text-muted', variant === 'compact' && 'text-sm', variant === 'default' && 'type-body')}>{description}</p>
            {action && <div>{action}</div>}
        </div>
    );
}
