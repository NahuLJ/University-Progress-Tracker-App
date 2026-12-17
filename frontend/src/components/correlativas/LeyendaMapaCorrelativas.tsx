import { StatusBadge } from '../ui/StatusBadge';
import type { GrafoMapa } from '../../types/correlativas.types';

interface LeyendaMapaCorrelativasProps {
    grafo: GrafoMapa;
    enfocando?: boolean;
    totalMaterias?: number;
    mostrarCompletadaEnPeriodo?: boolean;
}

export function LeyendaMapaCorrelativas({
    grafo,
    enfocando = false,
    totalMaterias,
    mostrarCompletadaEnPeriodo,
}: LeyendaMapaCorrelativasProps) {
    const tieneCompletadasEnPeriodo =
        mostrarCompletadaEnPeriodo ??
        grafo.nodos.some((nodo) => nodo.estado === 'CompletadaEnPeriodo');

    return (
        <div className="flex flex-wrap items-center gap-3 border-b border-hairline px-4 py-3">
            <span className="label">Referencias</span>

            <StatusBadge estado="Completada" />
            {tieneCompletadasEnPeriodo && (
                <StatusBadge estado="CompletadaEnPeriodo" />
            )}
            <StatusBadge estado="En Proceso" />
            <StatusBadge estado="Pendiente" />

            <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                <svg
                    width="22"
                    height="8"
                    viewBox="0 0 22 8"
                    aria-hidden="true"
                    className="text-accent-primary/70"
                >
                    <path d="M0 4h16" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M15 1l5 3-5 3z" fill="currentColor" />
                </svg>
                correlativa
            </span>

            {grafo.faltantes > 0 && (
                <span
                    className="badge badge-warning"
                    title="Hay correlativas que apuntan a materias que ya no están en el plan"
                >
                    {grafo.faltantes} fuera del plan
                </span>
            )}

            <span className="ml-auto font-mono text-[11px] text-text-muted">
                {enfocando && totalMaterias !== undefined
                    ? `${grafo.nodos.length} de ${totalMaterias} materias`
                    : `${grafo.nodos.length} materias`}{' '}
                · {grafo.aristas.length} correlativas
            </span>
        </div>
    );
}
