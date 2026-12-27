import { useNavigate } from 'react-router-dom';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { formatearDuracion, formatearFecha } from '../../utils/formato';
import { Icon } from '../ui/Icon';

interface CarreraCardProps {
    carrera: any;
    onClick?: () => void;
    inscripto?: boolean;
    desinscripto?: boolean;
    fechaInicio?: string;
    mostrarProgreso?: boolean;
}

export function CarreraCard({
    carrera,
    onClick,
    inscripto = false,
    desinscripto = false,
    fechaInicio,
    mostrarProgreso = false,
}: CarreraCardProps) {
    const navigate = useNavigate();

    const verPlan = () => {
        if (onClick) onClick();
        else navigate(`/carreras/${carrera.carreraId}`);
    };

    const duracionAnios = carrera.duracionAnios;
    const duracionCuatrimestres =
        carrera.duracionEstimadaCuatrimestres ??
        (duracionAnios ? Math.round(duracionAnios * 2) : null);

    const duracionTexto = duracionAnios != null && duracionCuatrimestres != null
        ? `${formatearDuracion(duracionAnios)} años (${duracionCuatrimestres} cuatrimestres)`
        : duracionCuatrimestres != null
            ? `${duracionCuatrimestres} cuatrimestres`
            : '—';

    // Calcular progreso cuando se solicita
    let porcentaje: number | null = null;
    let materiasCompletadas = 0;
    let materiasTotales = 0;

    if (mostrarProgreso && carrera.materiasAprobadas !== undefined && carrera.materiasTotales !== undefined) {
        materiasCompletadas = carrera.materiasAprobadas;
        materiasTotales = carrera.materiasTotales;
        porcentaje = Math.round((materiasCompletadas / materiasTotales) * 100);
    }

    return (
        <Card interactive onClick={verPlan} className="h-full">
            <div className="flex h-full flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                    <h3 className="type-card-title min-w-0 break-words">{carrera.nombre}</h3>
                    {inscripto && (
                        <Badge variant="success" size="sm" className="shrink-0 whitespace-nowrap">
                            Inscripta
                        </Badge>
                    )}
                    {desinscripto && (
                        <Badge variant="warning" size="sm" className="shrink-0 whitespace-nowrap">
                            Desinscripta
                        </Badge>
                    )}
                </div>

                {carrera.descripcion && (
                    <p className="line-clamp-2 text-sm text-text-subtle">{carrera.descripcion}</p>
                )}

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-muted">
                    <span>{duracionTexto}</span>
                    {fechaInicio && <span>Inicio {formatearFecha(fechaInicio)}</span>}
                    {mostrarProgreso && porcentaje !== null && (
                        <Badge variant="info" size="sm" className="whitespace-nowrap">
                            {porcentaje}%{porcentaje >= 100 ? ' (Completa)' : ''}
                        </Badge>
                    )}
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
