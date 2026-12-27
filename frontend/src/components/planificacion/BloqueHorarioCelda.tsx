import type React from 'react';
import { Icon } from '../ui/Icon';
import { usePlanificacionStore } from '../../store/planificacion.store';
import { MateriaPlanificadaChip } from './MateriaPlanificadaChip';
import type { CSSProperties } from 'react';
import type { MateriaEnCelda } from '../../types/planificacion.types';

interface BloqueHorarioCeldaProps {
    bloqueId: number;
    dia: string;
    materia?: MateriaEnCelda | null;
    onDrop: (bloqueId: number, dia: string, materiaId: number) => void;
    onMoveDrop: (bloqueId: number, dia: string, sourceKey: string) => void;
    onBeforeQuitar?: (materia: MateriaEnCelda, bloqueId: number, dia: string) => void;
    idsCompletadas?: Set<number>;
    style?: CSSProperties;
}

export function BloqueHorarioCelda({ bloqueId, dia, materia, onDrop, onMoveDrop, onBeforeQuitar, idsCompletadas, style }: BloqueHorarioCeldaProps) {
    const draggedMateriaId = usePlanificacionStore((s) => s.draggedMateriaId);
    const draggedFromKey = usePlanificacionStore((s) => s.draggedFromKey);
    const hoveredCell = usePlanificacionStore((s) => s.hoveredCell);
    const isPreview = hoveredCell?.bloqueId === bloqueId && hoveredCell?.dia === dia && draggedMateriaId !== null;
    const haySeleccion = draggedMateriaId !== null || draggedFromKey !== null;

    const clearDragState = () => {
        const state = usePlanificacionStore.getState();
        state.setHoveredCell(null);
        state.setDraggedMateriaId(null);
        state.setDraggedFromKey(null);
    };

    const handleDragEnter = (e: React.DragEvent) => {
        e.preventDefault();
        usePlanificacionStore.getState().setHoveredCell({ bloqueId, dia });
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const state = usePlanificacionStore.getState();
        const draggedFrom = state.draggedFromKey;
        const destKey = `${bloqueId}-${dia}`;
        if (draggedFrom !== null && draggedFrom !== destKey && state.celdas[draggedFrom]) {
            onMoveDrop(bloqueId, dia, draggedFrom);
            clearDragState();
            return;
        }
        const draggedId = state.draggedMateriaId;
        if (draggedId !== null) {
            onDrop(bloqueId, dia, draggedId);
        }
        clearDragState();
    };

    const handleClick = () => {
        const state = usePlanificacionStore.getState();
        const draggedFrom = state.draggedFromKey;
        const destKey = `${bloqueId}-${dia}`;
        if (draggedFrom !== null && draggedFrom !== destKey && state.celdas[draggedFrom]) {
            onMoveDrop(bloqueId, dia, draggedFrom);
            clearDragState();
            return;
        }
        const draggedId = state.draggedMateriaId;
        if (draggedId !== null) {
            onDrop(bloqueId, dia, draggedId);
            clearDragState();
        }
    };

    const handleQuitar = () => {
        usePlanificacionStore.getState().quitarMateria(bloqueId, dia);
    };

    const handleBeforeQuitar = (m: MateriaEnCelda) => {
        if (onBeforeQuitar) onBeforeQuitar(m, bloqueId, dia);
    };

    const esCompletada = materia ? idsCompletadas?.has(materia.materiaId) ?? false : false;

    if (materia) {
        return (
            <MateriaPlanificadaChip
                materia={materia}
                onQuitar={handleQuitar}
                onBeforeQuitar={onBeforeQuitar ? handleBeforeQuitar : undefined}
                esCompletada={esCompletada}
                style={style}
                bloqueId={bloqueId}
                dia={dia}
            />
        );
    }

    return (
        <button
            type="button"
            data-bloque={bloqueId}
            data-dia={dia}
            style={style}
            aria-label={`Bloque ${bloqueId}, ${dia}, disponible para asignar`}
            className={`group min-h-12 min-w-0 h-full overflow-hidden p-1 border border-dashed rounded-md transition-colors cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page ${
                isPreview
                    ? 'border-accent-primary bg-accent-primary/20'
                    : haySeleccion
                        ? 'border-accent-primary/50 bg-accent-primary/10 hover:border-accent-primary hover:bg-accent-primary/20'
                        : 'border-hairline hover:border-accent-primary/50 hover:bg-bg-surface-secondary/60'
            }`}
            onClick={handleClick}
            onDragEnter={handleDragEnter}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
        >
            <span
                className={`flex h-full items-center justify-center text-text-muted transition-opacity ${
                    haySeleccion || isPreview
                        ? 'opacity-80'
                        : 'opacity-40 group-hover:opacity-100 group-focus-visible:opacity-100'
                }`}
                aria-hidden="true"
            >
                <Icon name="plus" className="h-4 w-4" />
            </span>
        </button>
    );
}
