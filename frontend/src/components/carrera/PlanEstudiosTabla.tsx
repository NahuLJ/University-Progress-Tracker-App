import { useId, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Icon } from '../ui/Icon';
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
    'xl:grid-cols-[2.5rem_5.5rem_minmax(0,1fr)_4rem_5rem_3.5rem_6rem_minmax(10rem,max-content)]';
const GAP = 'gap-x-4';

const COLUMNAS_HEADER = [
    { label: 'N.º', className: 'text-center' },
    { label: 'Código', className: 'text-left' },
    { label: 'Materia', className: 'text-left' },
    { label: 'Créd.', className: 'text-center' },
    { label: 'Carga', className: 'text-center' },
    { label: 'Nota', className: 'text-center' },
    { label: 'Tipo', className: 'text-left' },
    { label: 'Estado', className: 'text-left' },
];

interface MateriaFilaProps {
    materia: MateriaPlanEstudios;
    onMateriaClick?: (materia: MateriaPlanEstudios) => void;
}

function MateriaFila({ materia, onMateriaClick }: MateriaFilaProps) {
    const estado = resolverEstadoMateria(materia);
    const textoEstado = etiquetaEstadoMateria(estado, materia.periodoCompletado);
    const [detalleAbierto, setDetalleAbierto] = useState(false);
    const detalleId = useId();
    const clickeable = Boolean(onMateriaClick);

    const abrirDetalle = () => {
        onMateriaClick?.(materia);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (!clickeable) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            abrirDetalle();
        }
    };

    const nombre = (
        <span
            className={cn(
                'font-medium text-text-default',
                clickeable && 'transition-colors group-hover:text-accent-text',
            )}
        >
            {materia.nombre}
        </span>
    );

    return (
        <>
            <div
                role="row"
                tabIndex={clickeable ? 0 : undefined}
                onClick={clickeable ? abrirDetalle : undefined}
                onKeyDown={handleKeyDown}
                className={cn(
                    'group hidden border-b border-hairline px-5 py-3 text-sm transition-colors xl:grid xl:items-center',
                    clickeable &&
                        'cursor-pointer hover:bg-bg-surface-secondary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-text',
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
                    {nombre}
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
                <div
                    role="cell"
                    className="text-center font-mono text-xs text-text-muted tabular-nums"
                >
                    {materia.nota ?? '—'}
                </div>
                <div role="cell" className="min-w-0 text-xs text-text-subtle">
                    {materia.tipoAprobacion ?? '—'}
                </div>
                <div role="cell" className="min-w-0">
                    <StatusBadge estado={estado} className="whitespace-nowrap leading-snug">
                        {textoEstado}
                    </StatusBadge>
                </div>
            </div>

            <div
                role="row"
                tabIndex={clickeable ? 0 : undefined}
                onClick={clickeable ? abrirDetalle : undefined}
                onKeyDown={handleKeyDown}
                className={cn(
                    'group rounded-md border border-hairline bg-bg-surface p-4 transition-colors xl:hidden',
                    clickeable &&
                        'cursor-pointer hover:bg-bg-surface-secondary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-surface',
                )}
            >
                <div role="cell">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                            <div className="break-words text-sm">{nombre}</div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                <span className="codigo-chip">{materia.codigo}</span>
                                <span className="font-mono text-xs text-text-muted tabular-nums">
                                    Nota {materia.nota ?? '—'}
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

                    <div className="mt-3 border-t border-hairline pt-2">
                        <button
                            type="button"
                            aria-expanded={detalleAbierto}
                            aria-controls={detalleId}
                            onClick={(event) => {
                                event.stopPropagation();
                                setDetalleAbierto((prev) => !prev);
                            }}
                            onKeyDown={(event) => event.stopPropagation()}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-control text-xs font-medium text-accent-text hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-surface sm:min-h-9"
                        >
                            {detalleAbierto ? 'Ocultar datos' : 'Ver más datos'}
                            <Icon
                                name="chevron"
                                className={cn(
                                    'h-4 w-4 transition-transform',
                                    detalleAbierto && 'rotate-180',
                                )}
                            />
                        </button>

                        {detalleAbierto && (
                            <dl
                                id={detalleId}
                                className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs"
                            >
                                <div>
                                    <dt className="text-text-muted">Orden</dt>
                                    <dd className="font-mono text-text-subtle tabular-nums">
                                        {materia.orden}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-text-muted">Créditos</dt>
                                    <dd className="font-mono text-text-subtle tabular-nums">
                                        {materia.creditos}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-text-muted">Carga horaria</dt>
                                    <dd className="font-mono text-text-subtle tabular-nums">
                                        {materia.cargaHoraria}h/sem
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-text-muted">Tipo de aprobación</dt>
                                    <dd className="text-text-subtle">
                                        {materia.tipoAprobacion ?? '—'}
                                    </dd>
                                </div>
                            </dl>
                        )}
                    </div>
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
                                        className="hidden border-b border-hairline xl:block"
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
                                        className="space-y-2 p-3 xl:space-y-0 xl:p-0"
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
