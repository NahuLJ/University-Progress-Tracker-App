import { Icon, type IconName } from '../ui/Icon';
import { cn } from '../../utils/cn';

interface EmptyStateProps {
    iconName: IconName;
    title: string;
    description: string;
    action?: React.ReactNode;
    className?: string;
}

export function EmptyState({ iconName, title, description, action, className }: EmptyStateProps) {
    return (
        <div className={cn('flex flex-col items-center px-4 py-12 text-center', className)}>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-control border border-hairline bg-bg-surface text-text-muted">
                <Icon name={iconName} className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-text-default">{title}</h2>
            <p className="type-body mt-1.5 mb-6 max-w-prose text-text-muted">{description}</p>
            {action && <div>{action}</div>}
        </div>
    );
}
