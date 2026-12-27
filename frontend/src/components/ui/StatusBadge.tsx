import { cn } from '../../utils/cn';

type EstadoMateria =
    | 'Completada'
    | 'CompletadaEnPeriodo'
    | 'En Proceso'
    | 'Pendiente';

interface EstiloEstado {
    dot: string;
    badge: string;
    label: string;
}

const ESTILOS: Record<EstadoMateria, EstiloEstado> = {
    Completada: {
        dot: 'bg-status-success',
        badge: 'badge badge-success',
        label: 'Completada',
    },
    CompletadaEnPeriodo: {
        dot: 'bg-status-celeste',
        badge: 'badge badge-celeste',
        label: 'Completada en período',
    },
    'En Proceso': {
        dot: 'bg-status-warning',
        badge: 'badge badge-warning',
        label: 'En Proceso',
    },
    Pendiente: {
        dot: 'bg-status-neutral',
        badge: 'badge badge-neutral',
        label: 'Pendiente',
    },
};

const ESTILOS_FALLBACK: EstiloEstado = {
    dot: 'bg-status-neutral',
    badge: 'badge badge-neutral',
    label: 'Pendiente',
};

function obtenerEstilo(estado?: string): EstiloEstado {
    return (ESTILOS as Record<string, EstiloEstado>)[estado ?? ''] ?? ESTILOS_FALLBACK;
}

export function StatusDot({ estado, className }: { estado?: string; className?: string }) {
    const estilo = obtenerEstilo(estado);
    return (
        <span
            className={cn('inline-block w-2.5 h-2.5 rounded-full', estilo.dot, className)}
            role="img"
            aria-label={estilo.label}
        />
    );
}

export function StatusBadge({ estado, children, className }: { estado?: string; children?: React.ReactNode; className?: string }) {
    const estilo = obtenerEstilo(estado);
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5',
                estilo.badge,
                className,
            )}
        >
            <span className={cn('inline-block w-1.5 h-1.5 rounded-full', estilo.dot)} aria-hidden="true" />
            {children ?? estilo.label}
        </span>
    );
}
