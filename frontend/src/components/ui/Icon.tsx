import type { LucideIcon } from 'lucide-react';
import { Icons, type IconName } from './icons';

export type { IconName };

interface IconProps {
    name: IconName;
    className?: string;
    strokeWidth?: number;
    /** Si el icono transmite información por sí solo, pasar un label accesible. */
    label?: string;
}

export function Icon({ name, className, strokeWidth = 2, label }: IconProps) {
    const Component: LucideIcon = Icons[name];
    return (
        <Component
            className={className}
            strokeWidth={strokeWidth}
            aria-hidden={label ? undefined : true}
            aria-label={label}
            role={label ? 'img' : undefined}
        />
    );
}
