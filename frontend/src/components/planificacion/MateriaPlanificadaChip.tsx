import { Icon } from '../ui/Icon';
import { usePlanificacionStore } from '../../store/planificacion.store';
import type { CSSProperties } from 'react';
import type { MateriaEnCelda } from '../../types/planificacion.types';

interface MateriaPlanificadaChipProps {
    materia: MateriaEnCelda;
    onQuitar: () => void;
    onBeforeQuitar?: (materia: MateriaEnCelda, bloqueId: number, dia: string) => void;
    esCompletada?: boolean;
    style?: CSSProperties;
    bloqueId?: number;
    dia?: string;
}

export function MateriaPlanificadaChip({ materia, onQuitar, onBeforeQuitar, esCompletada, style, bloqueId, dia }: MateriaPlanificadaChipProps) {
    const key = bloqueId !== undefined && dia !== undefined ? `${bloqueId}-${dia}` : undefined;
    const draggedFromKey = usePlanificacionStore((s) => s.draggedFromKey);
    const seleccionada = !esCompletada && key !== undefined && draggedFromKey === key;

    const handleDragStart = (e: React.DragEvent) => {
        if (esCompletada) { e.preventDefault(); return; }
        e.dataTransfer.setData('text/plain', materia.materiaId.toString());
        e.dataTransfer.effectAllowed = 'move';
        usePlanificacionStore.getState().setDraggedMateriaId(materia.materiaId);
        usePlanificacionStore.getState().setDraggedFromKey(key ?? null);
    };

    const handleDragEnd = () => {
        usePlanificacionStore.getState().setDraggedMateriaId(null);
        usePlanificacionStore.getState().setDraggedFromKey(null);
    };

    const handleSeleccionar = () => {
        if (esCompletada || key === undefined) return;
        const state = usePlanificacionStore.getState();
        if (state.draggedFromKey === key) {
            state.setDraggedFromKey(null);
            state.setDraggedMateriaId(null);
        } else {
            state.setDraggedMateriaId(materia.materiaId);
            state.setDraggedFromKey(key);
        }
    };

    const handleQuitarClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (esCompletada) return;
        if (onBeforeQuitar && bloqueId !== undefined && dia !== undefined) {
            onBeforeQuitar(materia, bloqueId, dia);
        } else {
            onQuitar();
        }
    };

    return (
        <div
            data-bloque={bloqueId}
            data-dia={dia}
            style={style}
            className={`relative group min-h-12 min-w-0 h-full select-none rounded-md border transition-colors ${
                esCompletada
                    ? 'bg-status-success/15 text-status-success border-status-success/30 cursor-default opacity-70'
                    : seleccionada
                        ? 'bg-accent-primary/25 text-accent-text border-accent-primary'
                        : 'bg-accent-primary/15 text-accent-text border-accent-primary/30'
            }`}
        >
            <button
                type="button"
                draggable={!esCompletada}
                aria-pressed={esCompletada ? undefined : seleccionada}
                aria-label={
                    esCompletada
                        ? `${materia.nombre} (completada)`
                        : `Seleccionar ${materia.nombre} para mover`
                }
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onClick={handleSeleccionar}
                className={`flex h-full min-h-12 w-full flex-col items-start justify-center gap-1 px-1.5 py-1.5 text-left focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page ${
                    esCompletada ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
                }`}
            >
                <span className="flex w-full justify-start pr-4">
                    <span className="codigo-chip max-w-full px-1.5 py-0.5 text-xs leading-none">
                        {materia.codigo}
                    </span>
                </span>
                <span className="w-full break-words text-xs font-medium leading-snug">
                    {materia.nombre}
                </span>
                {esCompletada && (
                    <span className="text-xs leading-tight text-status-success/80">
                        Completada
                    </span>
                )}
            </button>
            {!esCompletada && (
                <button
                    type="button"
                    onClick={handleQuitarClick}
                    aria-label={`Quitar ${materia.nombre}`}
                    title="Quitar materia"
                    className="absolute right-0.5 top-0.5 inline-flex h-11 w-11 items-center justify-center rounded opacity-100 transition-opacity hover:bg-accent-primary/20 hover:text-text-default focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10 sm:w-10 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                >
                    <Icon name="close" className="h-3.5 w-3.5" />
                </button>
            )}
        </div>
    );
}
