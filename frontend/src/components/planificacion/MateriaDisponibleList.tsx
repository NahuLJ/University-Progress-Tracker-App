import { useMemo } from 'react';
import { Card } from '../ui/Card';
import { usePlanificacionStore } from '../../store/planificacion.store';
import { horasAsignadas, HORAS_POR_BLOQUE } from '../../types/planificacion.types';
import type { MateriaEnCelda } from '../../types/planificacion.types';

interface MateriaDisponibleListProps {
    materias: MateriaEnCelda[];
}

export function MateriaDisponibleList({ materias }: MateriaDisponibleListProps) {
    const celdas = usePlanificacionStore((s) => s.celdas);
    const draggedMateriaId = usePlanificacionStore((s) => s.draggedMateriaId);
    const draggedFromKey = usePlanificacionStore((s) => s.draggedFromKey);
    const ordenadas = useMemo(
        () => [...materias].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
        [materias],
    );

    const toggleSeleccion = (materiaId: number) => {
        const state = usePlanificacionStore.getState();
        if (state.draggedMateriaId === materiaId && state.draggedFromKey === null) {
            state.setDraggedMateriaId(null);
        } else {
            state.setDraggedFromKey(null);
            state.setDraggedMateriaId(materiaId);
        }
    };

    if (ordenadas.length === 0) {
        return (
            <Card className="h-full">
                <h3 className="text-sm font-semibold mb-3">Materias disponibles</h3>
                <p className="text-text-muted text-sm">No hay materias pendientes para planificar</p>
            </Card>
        );
    }

    return (
        <Card className="h-full">
            <h3 className="text-sm font-semibold mb-3">Materias disponibles</h3>
            <p className="text-xs text-text-muted mb-2">
                Arrastrá una materia a un bloque o seleccionala y luego tocá un bloque vacío.
            </p>
            <div className="space-y-2 max-h-[calc(100vh-300px)] overflow-y-auto">
                {ordenadas.map((materia) => {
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
                            className={`w-full text-left p-3 border rounded-md cursor-grab active:cursor-grabbing select-none transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary ${
                                seleccionada
                                    ? 'border-accent-primary bg-accent-primary/10'
                                    : 'border-hairline hover:bg-bg-surface-secondary'
                            }`}
                        >
                            <div className="font-medium text-sm text-text-default">{materia.nombre}</div>
                            <div className="text-xs text-text-muted">
                                {materia.codigo} &bull; {materia.creditos} créditos &bull; {materia.cargaHoraria}h/sem
                                {yaAsignadas > 0 && (
                                    <span className="text-status-warning"> &bull; {yaAsignadas}h asignadas, restan {restan}h ({bloquesRestantes} bloques)</span>
                                )}
                            </div>
                            {materia.excepcionCorrelativa && (
                                <span className="badge bg-status-warning/15 text-status-warning mt-1">
                                    Excepción: falta {materia.correlativaFaltante?.nombre}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </Card>
    );
}
