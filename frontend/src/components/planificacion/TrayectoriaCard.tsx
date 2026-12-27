import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { formatearFecha } from '../../utils/formato';
import type { PeriodoPlanificacion, Trayectoria } from '../../types/planificacion.types';

const ORDEN_INSTANCIA: Record<string, number> = {
    Verano: 0,
    '1er Cuatrimestre': 1,
    '2do Cuatrimestre': 2,
};

function compararPeriodos(a: PeriodoPlanificacion, b: PeriodoPlanificacion): number {
    if (a.anio !== b.anio) return a.anio - b.anio;
    return (ORDEN_INSTANCIA[a.instancia] ?? 0) - (ORDEN_INSTANCIA[b.instancia] ?? 0);
}

interface TrayectoriaCardProps {
    trayectoria: Trayectoria;
    onClick: (trayectoriaId: number) => void;
}

export function TrayectoriaCard({ trayectoria, onClick }: TrayectoriaCardProps) {
    const planificaciones = trayectoria.planificaciones ?? [];
    const cantidad = planificaciones.length;
    const ordenadas = [...planificaciones].sort(compararPeriodos);
    const primera = ordenadas[0];
    const ultima = ordenadas[ordenadas.length - 1];
    const rango = !primera || !ultima
        ? null
        : cantidad === 1
            ? `${primera.anio} ${primera.instancia}`
            : `${primera.anio} ${primera.instancia} – ${ultima.anio} ${ultima.instancia}`;

    const materias = new Set<number>();
    for (const periodo of planificaciones) {
        for (const mp of periodo.materiasPlanificadas ?? []) {
            if (mp.materia?.materiaId !== undefined) {
                materias.add(mp.materia.materiaId);
            }
        }
    }

    return (
        <Card interactive onClick={() => onClick(trayectoria.trayectoriaId)} className="h-full">
            <div className="flex h-full flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                    <h3 className="type-card-title min-w-0 break-words">{trayectoria.nombre}</h3>
                    <span className="shrink-0 text-xs text-text-muted">
                        {formatearFecha(trayectoria.creadoEn)}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-muted">
                    <span>
                        {cantidad === 0
                            ? 'Sin planificaciones'
                            : `${cantidad} ${cantidad === 1 ? 'planificación' : 'planificaciones'}`}
                    </span>
                    {rango && <span>{rango}</span>}
                    {materias.size > 0 && (
                        <span>
                            {materias.size} {materias.size === 1 ? 'materia' : 'materias'}
                        </span>
                    )}
                </div>

                <div className="mt-auto flex items-center justify-end border-t border-hairline pt-3">
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-accent-text">
                        Abrir
                        <Icon name="chevronRight" className="h-4 w-4" />
                    </span>
                </div>
            </div>
        </Card>
    );
}
