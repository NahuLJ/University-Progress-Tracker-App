import { useId } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { cn } from '../../utils/cn';
import { Icon } from '../ui/Icon';
import { Checkbox } from '../ui/Checkbox';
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

    const etiquetaCheckbox = actividad.completada
        ? `Desmarcar como completada: ${actividad.nombre}`
        : `Marcar como completada: ${actividad.nombre}`;

    return (
        <label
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
            <Checkbox
                checked={actividad.completada}
                onChange={toggle}
                disabled={!puedeCompletar || pendiente}
                aria-label={etiquetaCheckbox}
                aria-describedby={
                    conRequisitos && !requisitosCumplidos ? motivoId : undefined
                }
                className="mt-0.5 h-11 w-11"
            />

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
        </label>
    );
}
