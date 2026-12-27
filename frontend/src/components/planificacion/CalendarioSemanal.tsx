import React, { Fragment, useMemo, useState } from 'react';
import { usePlanificacionStore } from '../../store/planificacion.store';
import { BloqueHorarioCelda } from './BloqueHorarioCelda';
import { MateriaDisponibleList } from './MateriaDisponibleList';
import { ResumenCarga } from './ResumenCarga';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { cn } from '../../utils/cn';
import { horasAsignadas } from '../../types/planificacion.types';
import type { MateriaEnCelda } from '../../types/planificacion.types';

interface CalendarioSemanalProps {
    onBeforeQuitar?: (materia: MateriaEnCelda, bloqueId: number, dia: string) => void;
    idsCompletadas?: Set<number>;
}

const DIAS = [
    { id: 'Lunes', corto: 'Lun' },
    { id: 'Martes', corto: 'Mar' },
    { id: 'Miércoles', corto: 'Mié' },
    { id: 'Jueves', corto: 'Jue' },
    { id: 'Viernes', corto: 'Vie' },
    { id: 'Sábado', corto: 'Sáb' },
];

const BLOQUES = [
    { id: 1, label: '08-10' },
    { id: 2, label: '10-12' },
    { id: 3, label: '12-14' },
    { id: 4, label: '14-16' },
    { id: 5, label: '16-18' },
    { id: 6, label: '18-20' },
    { id: 7, label: '20-22' },
];

export function CalendarioSemanal({ onBeforeQuitar, idsCompletadas }: CalendarioSemanalProps) {
    const celdas = usePlanificacionStore((s) => s.celdas);
    const materiasDisponibles = usePlanificacionStore((s) => s.materiasDisponibles);
    const draggedMateriaId = usePlanificacionStore((s) => s.draggedMateriaId);
    const draggedFromKey = usePlanificacionStore((s) => s.draggedFromKey);

    const [diaMovil, setDiaMovil] = useState<string>('Lunes');
    const [mostrarPanel, setMostrarPanel] = useState(false);

    const materiasDisponiblesFiltradas = useMemo(() => {
        return materiasDisponibles.filter(
            (m) => horasAsignadas(m.materiaId, celdas) < m.cargaHoraria,
        );
    }, [materiasDisponibles, celdas]);

    const materiaSeleccionada = useMemo(() => {
        if (draggedMateriaId === null || draggedFromKey !== null) return null;
        return materiasDisponibles.find((m) => m.materiaId === draggedMateriaId) ?? null;
    }, [draggedMateriaId, draggedFromKey, materiasDisponibles]);

    const diaActual = DIAS.find((d) => d.id === diaMovil) ?? DIAS[0];

    const handleDrop = (bloqueId: number, dia: string, materiaId: number) => {
        usePlanificacionStore.getState().asignarMateria(bloqueId, dia, materiaId);
    };

    const handleMoveDrop = (bloqueId: number, dia: string, sourceKey: string) => {
        usePlanificacionStore.getState().moverMateria(sourceKey, bloqueId, dia);
    };

    const handleGridDragLeave = (e: React.DragEvent) => {
        const container = e.currentTarget;
        const related = e.relatedTarget as Node | null;
        if (!related || !container.contains(related)) {
            usePlanificacionStore.getState().setHoveredCell(null);
        }
    };

    const cancelarSeleccion = () => {
        const state = usePlanificacionStore.getState();
        state.setDraggedMateriaId(null);
        state.setDraggedFromKey(null);
    };

    return (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
            <Card
                padding="none"
                className="hidden max-h-[660px] min-h-0 flex-col overflow-hidden lg:flex"
            >
                <MateriaDisponibleList materias={materiasDisponiblesFiltradas} />
                <div className="shrink-0 border-t border-hairline p-4">
                    <ResumenCarga />
                </div>
            </Card>

            <Card
                padding="none"
                className="flex min-w-0 flex-col overflow-hidden lg:max-h-[660px]"
            >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-4 py-3">
                    {materiaSeleccionada ? (
                        <p className="text-xs text-accent-text" role="status">
                            {materiaSeleccionada.codigo} · {materiaSeleccionada.nombre}: tocá un
                            bloque para ubicarla.
                        </p>
                    ) : (
                        <p className="text-xs text-text-muted">
                            Elegí una materia y hacé clic en un bloque, o arrastrala al
                            calendario.
                        </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                        {materiaSeleccionada && (
                            <Button variant="ghost" size="sm" onClick={cancelarSeleccion}>
                                Cancelar selección
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            className="lg:hidden"
                            onClick={() => setMostrarPanel(true)}
                        >
                            <Icon name="plus" className="h-4 w-4" />
                            Agregar materia
                        </Button>
                    </div>
                </div>

                <div className="space-y-3 p-3 lg:hidden">
                    <div className="grid grid-cols-6 gap-1" role="group" aria-label="Elegir día">
                        {DIAS.map((dia) => {
                            const activo = dia.id === diaActual.id;
                            return (
                                <button
                                    key={dia.id}
                                    type="button"
                                    aria-pressed={activo}
                                    aria-label={dia.id}
                                    onClick={() => setDiaMovil(dia.id)}
                                    className={cn(
                                        'min-h-11 rounded-control border text-xs font-medium transition-colors',
                                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                                        activo
                                            ? 'border-accent-primary bg-accent-primary/15 text-accent-text'
                                            : 'border-hairline text-text-muted hover:text-text-default',
                                    )}
                                >
                                    {dia.corto}
                                </button>
                            );
                        })}
                    </div>

                    <div
                        className="grid grid-cols-[52px_minmax(0,1fr)] gap-1"
                        onDragLeave={handleGridDragLeave}
                        onDrop={handleGridDragLeave}
                    >
                        <div className="px-1 pb-1 text-xs text-text-muted">Hora</div>
                        <div className="px-1 pb-1 text-xs font-medium text-text-subtle">
                            {diaActual.id}
                        </div>
                        {BLOQUES.map((bloque) => {
                            const key = `${bloque.id}-${diaActual.id}`;
                            const materia = celdas[key] ?? null;
                            return (
                                <Fragment key={bloque.id}>
                                    <div className="flex min-h-12 items-center font-mono text-xs tabular-nums text-text-muted">
                                        {bloque.label}
                                    </div>
                                    <BloqueHorarioCelda
                                        key={key}
                                        bloqueId={bloque.id}
                                        dia={diaActual.id}
                                        materia={materia}
                                        onDrop={handleDrop}
                                        onMoveDrop={handleMoveDrop}
                                        onBeforeQuitar={onBeforeQuitar}
                                        idsCompletadas={idsCompletadas}
                                    />
                                </Fragment>
                            );
                        })}
                    </div>
                </div>

                <div className="hidden min-h-0 flex-1 overflow-auto p-3 lg:block">
                    <div
                        className="grid min-w-[680px] grid-cols-[56px_repeat(6,minmax(0,1fr))] gap-1"
                        onDragLeave={handleGridDragLeave}
                        onDrop={handleGridDragLeave}
                    >
                        <div
                            className="rounded-control bg-bg-surface-secondary p-2 text-xs font-medium text-text-subtle"
                            style={{ gridColumn: 1, gridRow: 1 }}
                        >
                            Horario
                        </div>
                        {DIAS.map((dia, i) => (
                            <div
                                key={`header-${dia.id}`}
                                className="rounded-control bg-bg-surface-secondary p-2 text-center text-xs font-medium text-text-subtle"
                                style={{ gridColumn: i + 2, gridRow: 1 }}
                            >
                                {dia.corto}
                            </div>
                        ))}
                        {BLOQUES.map((bloque) => (
                            <Fragment key={bloque.id}>
                                <div
                                    className="flex min-h-12 items-center font-mono text-xs tabular-nums text-text-muted"
                                    style={{ gridColumn: 1, gridRow: bloque.id + 1 }}
                                >
                                    {bloque.label}
                                </div>
                                {DIAS.map((dia, i) => {
                                    const key = `${bloque.id}-${dia.id}`;
                                    const materia = celdas[key] ?? null;
                                    return (
                                        <BloqueHorarioCelda
                                            key={key}
                                            bloqueId={bloque.id}
                                            dia={dia.id}
                                            materia={materia}
                                            onDrop={handleDrop}
                                            onMoveDrop={handleMoveDrop}
                                            onBeforeQuitar={onBeforeQuitar}
                                            idsCompletadas={idsCompletadas}
                                            style={{ gridColumn: i + 2, gridRow: bloque.id + 1 }}
                                        />
                                    );
                                })}
                            </Fragment>
                        ))}
                    </div>
                </div>
            </Card>

            <Modal
                isOpen={mostrarPanel}
                onClose={() => setMostrarPanel(false)}
                title="Agregar materia"
                size="lg"
            >
                <div className="flex max-h-[70vh] flex-col gap-4">
                    <MateriaDisponibleList
                        materias={materiasDisponiblesFiltradas}
                        onSeleccionar={() => setMostrarPanel(false)}
                        mostrarTitulo={false}
                    />
                    <div className="shrink-0 border-t border-hairline pt-4">
                        <ResumenCarga />
                    </div>
                </div>
            </Modal>
        </div>
    );
}
