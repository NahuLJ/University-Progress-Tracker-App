import { useId } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { cn } from '../../utils/cn';
import { Icon } from '../ui/Icon';
import type { CreditosProgreso } from '../../types/creditos.types';

interface Props {
    actividad: CreditosProgreso['actividades'][number];
    marcarCompletada: UseMutationResult<void, Error, number, unknown>;
    desmarcar: UseMutationResult<void, Error, number, unknown>;
}

export function ActividadCreditoRow({ actividad, marcarCompletada, desmarcar }: Props) {
    const motivoId = useId();
    const conRequisitos = actividad.requisitos.length > 0;
    const requisitosCumplidos = actividad.requisitosCumplidos;
    const puedeCompletar = !conRequisitos || requisitosCumplidos;
    const pendiente = marcarCompletada.isPending || desmarcar.isPending;
    const faltantes = actividad.requisitos.filter((r) => !r.aprobada).map((r) => r.nombre);

    const toggle = () => {
        if (pendiente || !puedeCompletar) return;
        if (actividad.completada) {
            if (actividad.progresoActividadId) {
                desmarcar.mutate(actividad.progresoActividadId);
            }
        } else {
            marcarCompletada.mutate(actividad.actividadCreditoId);
        }
    };

    const handleRowClick = (event: React.MouseEvent<HTMLDivElement>) => {
        if ((event.target as HTMLElement).closest('input, button, a, label')) return;
        toggle();
    };

    const etiquetaCheckbox = actividad.completada
        ? `Desmarcar como completada: ${actividad.nombre}`
        : `Marcar como completada: ${actividad.nombre}`;

    return (
        <div
            onClick={handleRowClick}
            className={cn(
                'flex items-start gap-2.5 rounded-md border px-3 py-2.5 transition-colors',
                actividad.completada
                    ? 'border-status-success/40 bg-status-success/[0.06]'
                    : 'border-hairline',
                puedeCompletar && !pendiente && 'cursor-pointer hover:bg-bg-surface-secondary',
                !puedeCompletar && 'cursor-not-allowed bg-bg-surface-secondary/40',
                pendiente && 'opacity-70',
            )}
        >
            <span className="relative mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center">
                <input
                    type="checkbox"
                    checked={actividad.completada}
                    onChange={toggle}
                    disabled={!puedeCompletar || pendiente}
                    aria-label={etiquetaCheckbox}
                    aria-describedby={
                        conRequisitos && !requisitosCumplidos ? motivoId : undefined
                    }
                    className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                />
                <span
                    aria-hidden="true"
                    className={cn(
                        'pointer-events-none flex h-5 w-5 items-center justify-center rounded border transition-colors',
                        actividad.completada
                            ? 'border-status-success bg-status-success text-bg-page'
                            : 'border-text-muted/60 bg-transparent text-transparent',
                        'peer-focus-visible:ring-2 peer-focus-visible:ring-accent-text peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-bg-surface',
                        !puedeCompletar && !actividad.completada && 'opacity-60',
                    )}
                >
                    <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={3}
                            d="M5 13l4 4L19 7"
                        />
                    </svg>
                </span>
            </span>

            <div className="min-w-0 flex-1">
                <p
                    className={cn(
                        'break-words text-sm font-medium',
                        actividad.completada ? 'text-text-subtle' : 'text-text-default',
                    )}
                >
                    {actividad.nombre}
                </p>

                {actividad.descripcion && (
                    <p className="mt-0.5 break-words text-xs text-text-muted">
                        {actividad.descripcion}
                    </p>
                )}

                {conRequisitos && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-text-muted">Requisitos:</span>
                        {actividad.requisitos.map((r) => (
                            <span
                                key={r.materiaId}
                                title={`${r.nombre}: ${r.aprobada ? 'aprobada' : 'pendiente'}`}
                                className={cn(
                                    'badge',
                                    r.aprobada ? 'badge-success' : 'badge-neutral',
                                )}
                            >
                                <Icon
                                    name={r.aprobada ? 'check' : 'lock'}
                                    className="h-3 w-3"
                                />
                                {r.codigo}
                                <span className="sr-only">
                                    {r.aprobada ? 'aprobada' : 'pendiente'}
                                </span>
                            </span>
                        ))}
                    </div>
                )}

                {conRequisitos && !requisitosCumplidos && (
                    <p
                        id={motivoId}
                        className="mt-1.5 flex items-start gap-1.5 text-xs text-status-warning"
                    >
                        <Icon name="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>Completá antes: {faltantes.join(', ')}</span>
                    </p>
                )}
            </div>

            <span
                className={cn(
                    'shrink-0 self-start whitespace-nowrap font-mono text-xs font-semibold tabular-nums',
                    actividad.completada ? 'text-text-muted' : 'text-accent-text',
                )}
            >
                +{actividad.creditos} créd.
            </span>
        </div>
    );
}
