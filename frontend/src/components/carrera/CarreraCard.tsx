import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ButtonLink } from '../ui/ButtonLink';
import { ProgressBar } from '../ui/ProgressBar';
import { Skeleton } from '../ui/Skeleton';
import { Icon } from '../ui/Icon';
import { useCarreraStore } from '../../store/carrera.store';
import { formatearDuracion, formatearFecha } from '../../utils/formato';

export type CarreraCardVariant = 'activa' | 'inactiva' | 'explorar';

interface CarreraCardData {
    carreraId: number;
    nombre: string;
    descripcion?: string | null;
    duracionAnios?: number | null;
    duracionEstimadaCuatrimestres?: number | null;
    materiasAprobadas?: number;
    materiasTotales?: number;
}

interface CarreraCardProps {
    carrera: CarreraCardData;
    variant?: CarreraCardVariant;
    fechaInicio?: string;
    usuarioCarreraId?: number;
    materiasAprobadas?: number;
    materiasTotales?: number;
}

export function CarreraCard({
    carrera,
    variant = 'explorar',
    fechaInicio,
    usuarioCarreraId,
    materiasAprobadas,
    materiasTotales,
}: CarreraCardProps) {
    const setUsuarioCarreraId = useCarreraStore((s) => s.setUsuarioCarreraId);

    const duracionAnios = carrera.duracionAnios;
    const duracionCuatrimestres =
        carrera.duracionEstimadaCuatrimestres ??
        (duracionAnios ? Math.round(duracionAnios * 2) : null);

    const duracionTexto =
        duracionAnios != null && duracionCuatrimestres != null
            ? `${formatearDuracion(duracionAnios)} años (${duracionCuatrimestres} cuatrimestres)`
            : duracionCuatrimestres != null
                ? `${duracionCuatrimestres} cuatrimestres`
                : '—';

    if (variant === 'activa') {
        const totalesRaw = materiasTotales ?? carrera.materiasTotales;
        const progresoDisponible = totalesRaw != null;
        const completadas = materiasAprobadas ?? carrera.materiasAprobadas ?? 0;
        const totales = totalesRaw ?? 0;
        const porcentaje = totales > 0 ? Math.round((completadas / totales) * 100) : 0;

        const handleContinuarProgreso = () => {
            if (usuarioCarreraId != null) {
                setUsuarioCarreraId(usuarioCarreraId);
            }
        };

        return (
            <Card className="h-full">
                <div className="flex h-full flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                        <h3 className="type-card-title min-w-0 break-words">{carrera.nombre}</h3>
                        <Badge variant="success" size="sm" className="shrink-0 whitespace-nowrap">
                            Inscripta
                        </Badge>
                    </div>

                    {carrera.descripcion && (
                        <p className="line-clamp-2 text-sm text-text-subtle">{carrera.descripcion}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-muted">
                        <span>{duracionTexto}</span>
                        {fechaInicio && <span>Inicio {formatearFecha(fechaInicio)}</span>}
                    </div>

                    {progresoDisponible ? (
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                                <span className="tabular-nums">
                                    {completadas} de {totales} materias
                                </span>
                                <span className="font-mono tabular-nums text-text-subtle">{porcentaje}%</span>
                            </div>
                            <ProgressBar
                                value={completadas}
                                max={totales > 0 ? totales : 100}
                                ariaLabel={`Progreso de ${carrera.nombre}: ${completadas} de ${totales} materias (${porcentaje}%)`}
                            />
                        </div>
                    ) : (
                        <div className="space-y-1.5" aria-busy="true">
                            <div className="flex items-center justify-between gap-2">
                                <Skeleton className="h-3 w-28" />
                                <Skeleton className="h-3 w-8" />
                            </div>
                            <Skeleton className="h-1.5 w-full rounded-full" />
                            <span className="sr-only">Cargando progreso de {carrera.nombre}</span>
                        </div>
                    )}

                    <div className="mt-auto flex flex-col gap-2 border-t border-hairline pt-3 sm:flex-row sm:items-center sm:justify-end">
                        <ButtonLink
                            to="/progreso"
                            size="sm"
                            onClick={handleContinuarProgreso}
                            className="w-full sm:w-auto"
                        >
                            Continuar progreso
                        </ButtonLink>
                        <ButtonLink
                            to={`/carreras/${carrera.carreraId}`}
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto"
                        >
                            Ver plan
                        </ButtonLink>
                    </div>
                </div>
            </Card>
        );
    }

    if (variant === 'inactiva') {
        return (
            <Card to={`/carreras/${carrera.carreraId}`} className="h-full">
                <div className="flex h-full flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-3">
                        <h3 className="type-card-title min-w-0 break-words">{carrera.nombre}</h3>
                        <Badge variant="warning" size="sm" className="shrink-0 whitespace-nowrap">
                            Desinscripta
                        </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-muted">
                        <span>{duracionTexto}</span>
                        {fechaInicio && <span>Inicio {formatearFecha(fechaInicio)}</span>}
                    </div>

                    <div className="mt-auto flex items-center justify-end border-t border-hairline pt-3">
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-accent-text">
                            Ver plan
                            <Icon name="chevronRight" className="h-4 w-4" />
                        </span>
                    </div>
                </div>
            </Card>
        );
    }

    return (
        <Card to={`/carreras/${carrera.carreraId}`} className="h-full">
            <div className="flex h-full flex-col gap-3">
                <h3 className="type-card-title min-w-0 break-words">{carrera.nombre}</h3>

                {carrera.descripcion && (
                    <p className="line-clamp-2 text-sm text-text-subtle">{carrera.descripcion}</p>
                )}

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-muted">
                    <span>{duracionTexto}</span>
                </div>

                <div className="mt-auto flex items-center justify-end border-t border-hairline pt-3">
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-accent-text">
                        Ver plan
                        <Icon name="chevronRight" className="h-4 w-4" />
                    </span>
                </div>
            </div>
        </Card>
    );
}
