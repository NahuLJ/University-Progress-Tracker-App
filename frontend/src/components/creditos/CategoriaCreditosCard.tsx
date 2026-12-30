import { useId, useState } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { cn } from '../../utils/cn';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';
import { ActividadCreditoRow } from './ActividadCreditoRow';
import type { CreditosProgreso } from '../../types/creditos.types';

interface Props {
    categoria: CreditosProgreso['categorias'][number];
    actividades: CreditosProgreso['actividades'];
    marcarCompletada: UseMutationResult<void, Error, number, unknown>;
    desmarcar: UseMutationResult<void, Error, number, unknown>;
}

export function CategoriaCreditosCard({
    categoria,
    actividades,
    marcarCompletada,
    desmarcar,
}: Props) {
    const [open, setOpen] = useState(false);
    const contentId = useId();
    const porcentaje = categoria.minimo > 0 ? (categoria.obtenidos / categoria.minimo) * 100 : 0;
    const etiquetaActividades =
        actividades.length === 1 ? '1 actividad' : `${actividades.length} actividades`;

    return (
        <Card
            padding="none"
            className="overflow-hidden [&:has(>button:focus-visible)]:ring-2 [&:has(>button:focus-visible)]:ring-accent-text [&:has(>button:focus-visible)]:ring-offset-2 [&:has(>button:focus-visible)]:ring-offset-bg-page"
        >
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-controls={contentId}
                className={cn(
                    'w-full px-5 py-4 text-left transition-colors hover:bg-bg-surface-secondary',
                    'focus:outline-none',
                )}
            >
                <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                        <span className="type-card-title block break-words">
                            {categoria.nombre}
                        </span>
                        <span className="mt-0.5 block text-xs text-text-muted">
                            Mínimo {categoria.minimo} · obtenidos {categoria.obtenidos} ·{' '}
                            {etiquetaActividades}
                        </span>
                    </span>
                    <span className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                        {categoria.cumplida ? (
                            <Badge variant="success">Cumplida</Badge>
                        ) : (
                            <Badge variant="default">Pendiente</Badge>
                        )}
                        <span className="badge-neutral tabular-nums">
                            {categoria.obtenidos}/{categoria.minimo}
                        </span>
                        <svg
                            className={cn(
                                'h-5 w-5 text-text-muted transition-transform',
                                open && 'rotate-180',
                            )}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 9l-7 7-7-7"
                            />
                        </svg>
                    </span>
                </span>
            </button>

            <div className="px-5 pb-4">
                <ProgressBar
                    value={porcentaje}
                    color={categoria.cumplida ? 'success' : 'primary'}
                    ariaLabel={`Progreso de ${categoria.nombre}`}
                />
            </div>

            <div
                id={contentId}
                aria-hidden={open ? undefined : true}
                inert={open ? undefined : true}
                className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-300',
                    open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                )}
            >
                <div className="min-h-0 overflow-hidden">
                    <div className="border-t border-hairline px-5 py-4">
                        {actividades.length === 0 ? (
                            <p className="text-sm text-text-muted">
                                Sin actividades en esta categoría.
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {actividades.map((actividad) => (
                                    <ActividadCreditoRow
                                        key={actividad.actividadCreditoId}
                                        actividad={actividad}
                                        marcarCompletada={marcarCompletada}
                                        desmarcar={desmarcar}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Card>
    );
}
