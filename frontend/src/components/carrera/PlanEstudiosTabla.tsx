import { Badge } from '../ui/Badge';
import { StatusBadge } from '../ui/StatusBadge';
import {
    etiquetaEstadoMateria,
    resolverEstadoMateria,
} from '../../utils/estadoMateria';
import type {
    MateriaPlanEstudios,
    PlanEstudios,
} from '../../types/carrera.types';

interface PlanEstudiosTablaProps {
    planEstudios: PlanEstudios;
    onMateriaClick?: (materia: MateriaPlanEstudios) => void;
}

export function PlanEstudiosTabla({
    planEstudios,
    onMateriaClick,
}: PlanEstudiosTablaProps) {
    return (
        <div className="divide-y divide-hairline">
            {planEstudios.anios.map((anio) => (
                <div key={anio.anio}>
                    <div className="px-4 py-3 bg-bg-surface-secondary flex items-center gap-3">
                        <h4 className="text-sm font-semibold text-text-default">
                            {anio.anio}° Año
                        </h4>
                        <span className="badge badge-info">
                            {anio.cuatrimestres.reduce(
                                (s: number, c) => s + c.materias.length,
                                0,
                            )}
                        </span>
                    </div>
                    {anio.cuatrimestres.map((cuatrimestre) => (
                        <div key={cuatrimestre.cuatrimestre}>
                            <div className="px-4 py-2 bg-bg-surface border-b border-hairline flex items-center gap-3">
                                <span className="text-xs font-medium text-text-subtle">
                                    {cuatrimestre.cuatrimestre}° Cuatrimestre
                                </span>
                                <span className="badge badge-info">
                                    {cuatrimestre.materias.length}
                                </span>
                            </div>
                            <div>
                                <div className="grid grid-cols-12 gap-2 px-4 py-2 label border-b border-hairline">
                                    <div className="col-span-1 text-center">Nro</div>
                                    <div className="col-span-2 text-center">Código</div>
                                    <div className="col-span-3 text-center">Materia</div>
                                    <div className="col-span-1 text-center">Créditos</div>
                                    <div className="col-span-2 text-center">Carga Horaria</div>
                                    <div className="col-span-3 text-center">Estado</div>
                                </div>
                                {cuatrimestre.materias.map((materia) => {
                                    const estado = resolverEstadoMateria(materia);
                                    const textoEstado = etiquetaEstadoMateria(
                                        estado,
                                        materia.periodoCompletado,
                                    );
                                    return (
                                        <div
                                            key={materia.materiaId}
                                            className="grid grid-cols-12 gap-2 px-4 py-3 items-center hover:bg-bg-surface-secondary border-b border-hairline"
                                        >
                                            <span className="col-span-1 text-center text-text-subtle text-sm">
                                                {materia.orden}
                                            </span>
                                            <span className="col-span-2 flex justify-center">
                                                <Badge variant="info" size="sm">
                                                    {materia.codigo}
                                                </Badge>
                                            </span>
                                            <span className="col-span-3 text-center">
                                                {onMateriaClick ? (
                                                    <button
                                                        onClick={() =>
                                                            onMateriaClick(materia)
                                                        }
                                                        className="text-accent-primary hover:text-accent-primary/80 font-medium"
                                                    >
                                                        {materia.nombre}
                                                    </button>
                                                ) : (
                                                    <span className="font-medium text-text-default">
                                                        {materia.nombre}
                                                    </span>
                                                )}
                                            </span>
                                            <span className="col-span-1 text-center text-text-subtle text-sm">
                                                {materia.creditos}
                                            </span>
                                            <span className="col-span-2 text-center text-text-subtle text-sm">
                                                {materia.cargaHoraria}h/sem
                                            </span>
                                            <span className="col-span-3 flex justify-center">
                                                <StatusBadge estado={estado}>
                                                    {textoEstado}
                                                </StatusBadge>
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}
