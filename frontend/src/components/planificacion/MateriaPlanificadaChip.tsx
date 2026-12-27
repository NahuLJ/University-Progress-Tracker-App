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
            className={`relative group h-12 select-none rounded-md border transition-colors overflow-hidden ${
                esCompletada
                    ? 'bg-status-success/15 text-status-success border-status-success/30 cursor-default opacity-70'
                    : seleccionada
                        ? 'bg-accent-primary/25 text-accent-primary border-accent-primary'
                        : 'bg-accent-primary/15 text-accent-primary border-accent-primary/30'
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
                className={`flex flex-col justify-center items-center px-1 py-0.5 w-full h-full focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary ${
                    esCompletada ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
                }`}
            >
                <span className="text-xs font-semibold leading-tight text-center truncate w-full">{materia.codigo}</span>
                <span className="text-[11px] leading-tight text-center truncate w-full">{materia.nombre}</span>
                {esCompletada && (
                    <span className="text-[11px] text-status-success/70 leading-tight">Completada</span>
                )}
            </button>
            {!esCompletada && (
                <button
                    type="button"
                    onClick={handleQuitarClick}
                    aria-label={`Quitar ${materia.nombre}`}
                    title="Quitar materia"
                    className="absolute top-0.5 right-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(pointer:coarse)]:opacity-100 hover:text-text-default transition-opacity p-0.5 rounded hover:bg-accent-primary/20 focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
                >
                    <Icon name="close" className="w-3 h-3" />
                </button>
            )}
        </div>
    );
}
