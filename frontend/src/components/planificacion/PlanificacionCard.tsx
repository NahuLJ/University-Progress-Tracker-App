import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Icon } from '../ui/Icon';
import { formatearFecha } from '../../utils/formato';
import { HORAS_POR_BLOQUE } from '../../types/planificacion.types';
import type { PeriodoPlanificacion } from '../../types/planificacion.types';

interface PlanificacionCardProps {
    periodo: PeriodoPlanificacion;
    onClick: (periodoId: number) => void;
}

export function PlanificacionCard({ periodo, onClick }: PlanificacionCardProps) {
    const asignaciones = periodo.materiasPlanificadas ?? [];
    const materiasUnicas = new Set<number>();
    for (const mp of asignaciones) {
        if (mp.materia?.materiaId !== undefined) {
            materiasUnicas.add(mp.materia.materiaId);
        }
    }
    const horasSemanales = asignaciones.length * HORAS_POR_BLOQUE;
    const cantidadMaterias = materiasUnicas.size;

    return (
        <Card interactive onClick={() => onClick(periodo.periodoId)} className="h-full">
            <div className="flex h-full flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                    <h3 className="type-card-title min-w-0 break-words">
                        {periodo.nombre || `${periodo.anio} ${periodo.instancia}`}
                    </h3>
                    <Badge variant="info" size="sm" className="shrink-0 whitespace-nowrap">
                        {periodo.anio} {periodo.instancia}
                    </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-muted">
                    <span>
                        {cantidadMaterias === 0
                            ? 'Sin materias'
                            : `${cantidadMaterias} ${cantidadMaterias === 1 ? 'materia' : 'materias'}`}
                    </span>
                    {horasSemanales > 0 ? (
                        <span className="font-mono tabular-nums">{horasSemanales} h/sem</span>
                    ) : (
                        <span className="badge badge-neutral">Sin horario</span>
                    )}
                    {periodo.excepcionCorrelativas && (
                        <span className="badge badge-warning">Excepción</span>
                    )}
                </div>

                <div className="mt-auto flex items-end justify-between gap-3 border-t border-hairline pt-3">
                    <span className="text-xs text-text-muted">
                        {formatearFecha(periodo.creadoEn)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-accent-text">
                        Abrir
                        <Icon name="chevronRight" className="h-4 w-4" />
                    </span>
                </div>
            </div>
        </Card>
    );
}
