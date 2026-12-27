import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface PageContainerProps {
    children: ReactNode;
    /** Rompe el ancho máximo para árboles, mapas y calendarios. */
    bleed?: boolean;
    className?: string;
}

export function PageContainer({ children, bleed = false, className }: PageContainerProps) {
    return (
        <div className={cn('mx-auto w-full', bleed ? 'max-w-none' : 'max-w-[1320px]', className)}>
            {children}
        </div>
    );
}
