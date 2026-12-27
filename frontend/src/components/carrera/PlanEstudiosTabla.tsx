import { StatusBadge } from '../ui/StatusBadge';
import {
    etiquetaEstadoMateria,
    resolverEstadoMateria,
} from '../../utils/estadoMateria';
import { cn } from '../../utils/cn';
import type {
    MateriaPlanEstudios,
    PlanEstudios,
} from '../../types/carrera.types';

interface PlanEstudiosTablaProps {
    planEstudios: PlanEstudios;
    onMateriaClick?: (materia: MateriaPlanEstudios) => void;
}

const COLUMNAS =
    'lg:grid-cols-[3rem_6rem_minmax(0,1fr)_5rem_6rem_minmax(11rem,max-content)]';
const GAP = 'gap-x-5';

const COLUMNAS_HEADER = [
    { label: 'N.º', className: 'text-center' },
    { label: 'Código', className: 'text-left' },
    { label: 'Materia', className: 'text-left' },
    { label: 'Créd.', className: 'text-center' },
    { label: 'Carga', className: 'text-center' },
    { label: 'Estado', className: 'text-left' },
];

interface MateriaFilaProps {
    materia: MateriaPlanEstudios;
    onMateriaClick?: (materia: MateriaPlanEstudios) => void;
}

function MateriaFila({ materia, onMateriaClick }: MateriaFilaProps) {
    const estado = resolverEstadoMateria(materia);
    const textoEstado = etiquetaEstadoMateria(estado, materia.periodoCompletado);

    const nombreBoton = onMateriaClick ? (
        <button
            type="button"
            onClick={() => onMateriaClick(materia)}
            className="rounded-sm text-left font-medium text-accent-text transition-colors hover:text-accent-text/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-surface"
        >
            {materia.nombre}
        </button>
    ) : (
        <span className="font-medium text-text-default">{materia.nombre}</span>
    );

    return (
        <>
            <div
                role="row"
                className={cn(
                    'hidden border-b border-hairline px-5 py-3 text-sm transition-colors hover:bg-bg-surface-secondary/50 lg:grid lg:items-center',
                    GAP,
                    COLUMNAS,
                )}
            >
                <div
                    role="cell"
                    className="text-center font-mono text-xs text-text-muted tabular-nums"
                >
                    {materia.orden}
                </div>
                <div role="cell" className="min-w-0">
                    <span className="codigo-chip">{materia.codigo}</span>
                </div>
                <div role="cell" className="min-w-0">
                    {nombreBoton}
                </div>
                <div
                    role="cell"
                    className="text-center font-mono text-xs text-text-muted tabular-nums"
                >
                    {materia.creditos}
                </div>
                <div
                    role="cell"
                    className="text-center font-mono text-xs text-text-muted tabular-nums"
                >
                    {materia.cargaHoraria}h/sem
                </div>
                <div role="cell" className="min-w-0">
                    <StatusBadge estado={estado} className="whitespace-nowrap leading-snug">
                        {textoEstado}
                    </StatusBadge>
                </div>
            </div>

            <div
                role="row"
                className="rounded-md border border-hairline bg-bg-surface p-4 lg:hidden"
            >
                <div role="cell" className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="break-words text-sm">{nombreBoton}</div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <span className="codigo-chip">{materia.codigo}</span>
                            <span className="font-mono text-xs text-text-muted tabular-nums">
                                N.º {materia.orden}
                            </span>
                            <span className="font-mono text-xs text-text-muted tabular-nums">
                                {materia.creditos} créd.
                            </span>
                            <span className="font-mono text-xs text-text-muted tabular-nums">
                                {materia.cargaHoraria}h/sem
                            </span>
                        </div>
                    </div>
                    <StatusBadge
                        estado={estado}
                        className="max-w-full shrink-0 whitespace-normal text-left leading-snug"
                    >
                        {textoEstado}
                    </StatusBadge>
                </div>
            </div>
        </>
    );
}

export function PlanEstudiosTabla({
    planEstudios,
    onMateriaClick,
}: PlanEstudiosTablaProps) {
    return (
        <div>
            {planEstudios.anios.map((anio) => {
                const materiasAnio = anio.cuatrimestres.reduce(
                    (total, cuatrimestre) => total + cuatrimestre.materias.length,
                    0,
                );
                return (
                    <div key={anio.anio}>
                        <div className="flex items-center gap-3 bg-bg-surface-secondary px-5 py-3">
                            <h4 className="type-card-title">{anio.anio}° año</h4>
                            <span className="badge badge-neutral">
                                {materiasAnio}{' '}
                                {materiasAnio === 1 ? 'materia' : 'materias'}
                            </span>
                        </div>
                        {anio.cuatrimestres.map((cuatrimestre) => (
                            <div key={cuatrimestre.cuatrimestre}>
                                <div className="flex items-center gap-3 border-b border-hairline bg-bg-surface px-5 py-2.5">
                                    <h5 className="text-xs font-medium text-text-subtle">
                                        {cuatrimestre.cuatrimestre}° cuatrimestre
                                    </h5>
                                    <span className="badge badge-neutral">
                                        {cuatrimestre.materias.length}
                                    </span>
                                </div>
                                <div
                                    role="table"
                                    aria-label={`Materias de ${anio.anio}° año, ${cuatrimestre.cuatrimestre}° cuatrimestre`}
                                >
                                    <span className="sr-only">
                                        Materias de {anio.anio}° año, {cuatrimestre.cuatrimestre}° cuatrimestre
                                    </span>
                                    <div
                                        role="rowgroup"
                                        className="hidden border-b border-hairline lg:block"
                                    >
                                        <div
                                            role="row"
                                            className={cn(
                                                'grid items-center px-5 py-3',
                                                GAP,
                                                COLUMNAS,
                                            )}
                                        >
                                            {COLUMNAS_HEADER.map((columna) => (
                                                <span
                                                    key={columna.label}
                                                    role="columnheader"
                                                    className={cn('label', columna.className)}
                                                >
                                                    {columna.label}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                    <div
                                        role="rowgroup"
                                        className="space-y-2 p-3 lg:space-y-0 lg:p-0"
                                    >
                                        {cuatrimestre.materias.map((materia) => (
                                            <MateriaFila
                                                key={materia.materiaId}
                                                materia={materia}
                                                onMateriaClick={onMateriaClick}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                );
            })}
        </div>
    );
}
