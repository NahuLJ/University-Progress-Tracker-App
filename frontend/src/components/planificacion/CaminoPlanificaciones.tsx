import { cn } from '../../utils/cn';
import { Icon } from '../ui/Icon';
import type { PeriodoResumenSimulacion } from '../../types/progresoPlanificacion.types';

interface CaminoPlanificacionesProps {
    camino: (PeriodoResumenSimulacion & { esActual: boolean })[];
}

function PildoraPeriodo({
    periodo,
}: {
    periodo: PeriodoResumenSimulacion & { esActual: boolean };
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs',
                periodo.esActual
                    ? 'border-accent-primary/60 bg-accent-primary/10 font-medium text-accent-text'
                    : 'border-hairline bg-bg-surface-secondary text-text-subtle',
            )}
            title={periodo.nombre}
        >
            <span
                className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    periodo.esActual ? 'bg-accent-text' : 'bg-text-muted/70',
                )}
                aria-hidden="true"
            />
            <span className="whitespace-nowrap">{periodo.etiqueta}</span>
            {periodo.esActual && <span className="sr-only"> (período actual)</span>}
        </span>
    );
}

export function CaminoPlanificaciones({ camino }: CaminoPlanificacionesProps) {
    if (camino.length === 0) return null;

    return (
        <>
            {/* Móvil: secuencia vertical */}
            <ol className="ml-2 space-y-3 border-l border-hairline pl-4 sm:hidden">
                {camino.map((periodo) => (
                    <li key={periodo.periodoId} className="relative">
                        <span
                            className={cn(
                                'absolute -left-[22px] top-1/2 h-2 w-2 -translate-y-1/2 rounded-full',
                                periodo.esActual
                                    ? 'bg-accent-text ring-4 ring-accent-primary/15'
                                    : 'bg-text-muted/70',
                            )}
                            aria-hidden="true"
                        />
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <PildoraPeriodo periodo={periodo} />
                            <span className="text-xs text-text-muted">{periodo.nombre}</span>
                        </div>
                    </li>
                ))}
            </ol>

            {/* Escritorio: secuencia horizontal */}
            <ol className="hidden items-center sm:flex">
                {camino.map((periodo, indice) => (
                    <li key={periodo.periodoId} className="flex items-center">
                        {indice > 0 && (
                            <span
                                className="mx-1 flex items-center text-text-muted/60"
                                aria-hidden="true"
                            >
                                <span className="h-px w-4 bg-accent-primary/30" />
                                <Icon name="chevronRight" className="h-3.5 w-3.5" />
                                <span className="h-px w-4 bg-accent-primary/30" />
                            </span>
                        )}
                        <PildoraPeriodo periodo={periodo} />
                    </li>
                ))}
            </ol>
        </>
    );
}
