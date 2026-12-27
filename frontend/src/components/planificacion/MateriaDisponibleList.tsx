import { useMemo, useState } from 'react';
import { usePlanificacionStore } from '../../store/planificacion.store';
import { horasAsignadas, HORAS_POR_BLOQUE } from '../../types/planificacion.types';
import type { MateriaEnCelda } from '../../types/planificacion.types';

interface MateriaDisponibleListProps {
    materias: MateriaEnCelda[];
    /** Se llama al seleccionar una materia (útil para cerrar el panel en móvil). */
    onSeleccionar?: () => void;
    /** Oculta el título cuando el contenedor ya lo muestra (por ejemplo, un modal). */
    mostrarTitulo?: boolean;
}

export function MateriaDisponibleList({
    materias,
    onSeleccionar,
    mostrarTitulo = true,
}: MateriaDisponibleListProps) {
    const celdas = usePlanificacionStore((s) => s.celdas);
    const draggedMateriaId = usePlanificacionStore((s) => s.draggedMateriaId);
    const draggedFromKey = usePlanificacionStore((s) => s.draggedFromKey);
    const [busqueda, setBusqueda] = useState('');

    const ordenadas = useMemo(
        () => [...materias].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
        [materias],
    );

    const filtradas = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();
        if (!termino) return ordenadas;
        return ordenadas.filter(
            (materia) =>
                materia.nombre.toLowerCase().includes(termino) ||
                materia.codigo.toLowerCase().includes(termino),
        );
    }, [ordenadas, busqueda]);

    const toggleSeleccion = (materiaId: number) => {
        const state = usePlanificacionStore.getState();
        if (state.draggedMateriaId === materiaId && state.draggedFromKey === null) {
            state.setDraggedMateriaId(null);
        } else {
            state.setDraggedFromKey(null);
            state.setDraggedMateriaId(materiaId);
        }
        onSeleccionar?.();
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-3 px-4 pb-2 pt-4">
                {mostrarTitulo && <h3 className="type-card-title">Materias disponibles</h3>}
                <div className="relative">
                    <input
                        type="search"
                        value={busqueda}
                        onChange={(event) => setBusqueda(event.target.value)}
                        placeholder="Buscar por nombre o código…"
                        aria-label="Buscar materia disponible"
                        className="input pr-8"
                    />
                </div>
            </div>

            {ordenadas.length === 0 ? (
                <p className="px-4 pb-4 text-sm text-text-muted">
                    No hay materias pendientes para planificar.
                </p>
            ) : filtradas.length === 0 ? (
                <p className="px-4 pb-4 text-sm text-text-muted" role="status">
                    No hay materias que coincidan con «{busqueda.trim()}».
                </p>
            ) : (
                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-4">
                    {filtradas.map((materia) => {
                        const yaAsignadas = horasAsignadas(materia.materiaId, celdas);
                        const restan = materia.cargaHoraria - yaAsignadas;
                        const bloquesRestantes = Math.ceil(restan / HORAS_POR_BLOQUE);
                        const seleccionada =
                            draggedMateriaId === materia.materiaId && draggedFromKey === null;
                        return (
                            <button
                                key={materia.materiaId}
                                type="button"
                                draggable
                                aria-pressed={seleccionada}
                                aria-label={`Seleccionar ${materia.nombre} para planificar`}
                                onClick={() => toggleSeleccion(materia.materiaId)}
                                onDragStart={(e) => {
                                    e.dataTransfer.setData('text/plain', materia.materiaId.toString());
                                    e.dataTransfer.effectAllowed = 'move';
                                    usePlanificacionStore.getState().setDraggedMateriaId(materia.materiaId);
                                    usePlanificacionStore.getState().setDraggedFromKey(null);
                                }}
                                onDragEnd={() => {
                                    usePlanificacionStore.getState().setDraggedMateriaId(null);
                                    usePlanificacionStore.getState().setDraggedFromKey(null);
                                }}
                                className={`w-full cursor-grab select-none rounded-control border p-3 text-left transition-colors active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page ${
                                    seleccionada
                                        ? 'border-accent-primary bg-accent-primary/10'
                                        : 'border-hairline hover:bg-bg-surface-secondary'
                                }`}
                            >
                                <div className="text-sm font-medium text-text-default">
                                    {materia.nombre}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-text-muted">
                                    <span className="codigo-chip">{materia.codigo}</span>
                                    <span>
                                        {materia.creditos} créditos &bull; {materia.cargaHoraria} h/sem
                                    </span>
                                    {yaAsignadas > 0 && (
                                        <span className="text-status-warning">
                                            &bull; {yaAsignadas} h asignadas, restan {restan} h (
                                            {bloquesRestantes}{' '}
                                            {bloquesRestantes === 1 ? 'bloque' : 'bloques'})
                                        </span>
                                    )}
                                </div>
                                {materia.excepcionCorrelativa && (
                                    <span className="badge mt-1 bg-status-warning/15 text-status-warning">
                                        Excepción: falta {materia.correlativaFaltante?.nombre}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
