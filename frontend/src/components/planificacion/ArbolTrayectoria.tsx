import { useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { cn } from '../../utils/cn';
import { HORAS_POR_BLOQUE } from '../../types/planificacion.types';
import type { NodoTrayectoria, PeriodoPlanificacion } from '../../types/planificacion.types';

interface ArbolTrayectoriaProps {
    nodo: NodoTrayectoria;
    onNavigate: (periodoId: number) => void;
    onContinuar: (periodoId?: number) => void;
}

const ORDEN_INSTANCIA: Record<string, number> = {
    Verano: 0,
    '1er Cuatrimestre': 1,
    '2do Cuatrimestre': 2,
};

function ordenarHijos(hijos: NodoTrayectoria[]): NodoTrayectoria[] {
    return [...hijos].sort((a, b) => {
        const pa = a.periodo;
        const pb = b.periodo;
        if (!pa && !pb) return 0;
        if (!pa) return 1;
        if (!pb) return -1;
        if (pa.anio !== pb.anio) return pa.anio - pb.anio;
        return (ORDEN_INSTANCIA[pa.instancia] ?? 0) - (ORDEN_INSTANCIA[pb.instancia] ?? 0);
    });
}

function PeriodoCard({
    periodo,
    onOpen,
}: {
    periodo: PeriodoPlanificacion;
    onOpen: () => void;
}) {
    const asignaciones = periodo.materiasPlanificadas ?? [];
    const materias = new Map<number, string>();
    for (const mp of asignaciones) {
        if (mp.materia?.materiaId !== undefined) {
            materias.set(mp.materia.materiaId, mp.materia.nombre);
        }
    }
    const listaMaterias = [...materias.entries()].map(([id, nombre]) => ({ id, nombre }));
    const horas = asignaciones.length * HORAS_POR_BLOQUE;

    return (
        <Card
            interactive
            onClick={onOpen}
            padding="sm"
            className="h-full w-full md:w-72 md:shrink-0"
        >
            <div className="flex h-full flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="badge badge-info whitespace-nowrap">
                        {periodo.anio} {periodo.instancia}
                    </span>
                    {periodo.excepcionCorrelativas && (
                        <span className="badge badge-warning">Excepción</span>
                    )}
                </div>

                <h3 className="type-card-title mt-2 break-words">
                    {periodo.nombre || `${periodo.anio} ${periodo.instancia}`}
                </h3>

                <p className="mt-1 text-xs text-text-muted">
                    {listaMaterias.length === 0
                        ? 'Sin materias planificadas'
                        : `${listaMaterias.length} ${listaMaterias.length === 1 ? 'materia' : 'materias'}`}
                    {horas > 0 && (
                        <>
                            {' '}
                            · <span className="font-mono tabular-nums">{horas} h/sem</span>
                        </>
                    )}
                </p>

                {listaMaterias.length > 0 && (
                    <ul className="mt-3 space-y-1 text-sm text-text-subtle">
                        {listaMaterias.map((materia) => (
                            <li key={materia.id} className="flex items-start gap-2">
                                <span
                                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-primary/70"
                                    aria-hidden="true"
                                />
                                <span className="min-w-0 break-words">{materia.nombre}</span>
                            </li>
                        ))}
                    </ul>
                )}

                <div className="mt-auto flex items-center justify-end gap-1 pt-3 text-sm font-medium text-accent-text">
                    Abrir
                    <Icon name="chevronRight" className="h-4 w-4" />
                </div>
            </div>
        </Card>
    );
}

function BotonContinuar({
    periodo,
    onClick,
}: {
    periodo: PeriodoPlanificacion;
    onClick: () => void;
}) {
    const nombre = periodo.nombre || `${periodo.anio} ${periodo.instancia}`;
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={`Continuar desde ${nombre}`}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-accent-primary/50 bg-bg-surface px-3 py-1.5 text-xs font-medium text-accent-text transition-colors hover:border-accent-primary hover:bg-accent-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page"
        >
            <Icon name="plus" className="h-3.5 w-3.5" />
            Continuar desde acá
        </button>
    );
}

function NodoHorizontal({
    nodo,
    onNavigate,
    onContinuar,
}: {
    nodo: NodoTrayectoria;
    onNavigate: (periodoId: number) => void;
    onContinuar: (periodoId?: number) => void;
}) {
    if (!nodo.periodo) return null;
    const periodo = nodo.periodo;
    const hijos = ordenarHijos(nodo.hijos);

    return (
        <div className="flex items-center">
            <PeriodoCard periodo={periodo} onOpen={() => onNavigate(periodo.periodoId)} />
            <div className="flex items-center">
                <div className="h-px w-4 bg-accent-primary/35" aria-hidden="true" />
                <BotonContinuar
                    periodo={periodo}
                    onClick={() => onContinuar(periodo.periodoId)}
                />
                {hijos.length > 0 && (
                    <>
                        <div className="h-px w-4 bg-accent-primary/35" aria-hidden="true" />
                        <div className="flex flex-col gap-4 border-l border-accent-primary/35 py-2 pl-4">
                            {hijos.map((hijo, indice) => (
                                <div
                                    key={hijo.periodo?.periodoId ?? indice}
                                    className="flex items-center"
                                >
                                    <div
                                        className="h-px w-4 bg-accent-primary/35"
                                        aria-hidden="true"
                                    />
                                    <NodoHorizontal
                                        nodo={hijo}
                                        onNavigate={onNavigate}
                                        onContinuar={onContinuar}
                                    />
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

function NodoVertical({
    nodo,
    onNavigate,
    onContinuar,
}: {
    nodo: NodoTrayectoria;
    onNavigate: (periodoId: number) => void;
    onContinuar: (periodoId?: number) => void;
}) {
    if (!nodo.periodo) return null;
    const periodo = nodo.periodo;
    const hijos = ordenarHijos(nodo.hijos);

    return (
        <div>
            <PeriodoCard periodo={periodo} onOpen={() => onNavigate(periodo.periodoId)} />
            <div className="flex flex-col items-start">
                <div className="ml-5 h-4 w-px bg-accent-primary/35" aria-hidden="true" />
                <div className="ml-1">
                    <BotonContinuar
                        periodo={periodo}
                        onClick={() => onContinuar(periodo.periodoId)}
                    />
                </div>
            </div>
            {hijos.length > 0 && (
                <div className="ml-5 mt-2 space-y-4 border-l border-accent-primary/35 pb-1 pl-4">
                    {hijos.map((hijo, indice) => (
                        <NodoVertical
                            key={hijo.periodo?.periodoId ?? indice}
                            nodo={hijo}
                            onNavigate={onNavigate}
                            onContinuar={onContinuar}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;
const ZOOM_PASO = 0.25;

export function ArbolTrayectoria({ nodo, onNavigate, onContinuar }: ArbolTrayectoriaProps) {
    const [zoom, setZoom] = useState(1);
    const canvasRef = useRef<HTMLDivElement>(null);
    const arrastre = useRef({
        startX: 0,
        startY: 0,
        scrollLeft: 0,
        scrollTop: 0,
        movido: false,
    });
    const suprimirClick = useRef(false);
    const [arrastrando, setArrastrando] = useState(false);

    if (!nodo.periodo) return null;

    const acercar = () => setZoom((actual) => Math.min(ZOOM_MAX, Math.round((actual + ZOOM_PASO) * 100) / 100));
    const alejar = () => setZoom((actual) => Math.max(ZOOM_MIN, Math.round((actual - ZOOM_PASO) * 100) / 100));

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;
        const container = canvasRef.current;
        if (!container) return;

        arrastre.current = {
            startX: event.clientX,
            startY: event.clientY,
            scrollLeft: container.scrollLeft,
            scrollTop: container.scrollTop,
            movido: false,
        };

        const handleMove = (moveEvent: PointerEvent) => {
            const el = canvasRef.current;
            if (!el) return;
            const dx = moveEvent.clientX - arrastre.current.startX;
            const dy = moveEvent.clientY - arrastre.current.startY;

            if (!arrastre.current.movido && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
                arrastre.current.movido = true;
                setArrastrando(true);
            }

            if (arrastre.current.movido) {
                el.scrollLeft = arrastre.current.scrollLeft - dx;
                el.scrollTop = arrastre.current.scrollTop - dy;
                moveEvent.preventDefault();
            }
        };

        const handleUp = () => {
            if (arrastre.current.movido) {
                suprimirClick.current = true;
                window.setTimeout(() => {
                    suprimirClick.current = false;
                }, 0);
            }
            setArrastrando(false);
            document.removeEventListener('pointermove', handleMove);
            document.removeEventListener('pointerup', handleUp);
            document.removeEventListener('pointercancel', handleUp);
        };

        document.addEventListener('pointermove', handleMove);
        document.addEventListener('pointerup', handleUp);
        document.addEventListener('pointercancel', handleUp);
    };

    const handleClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
        if (!suprimirClick.current) return;
        event.preventDefault();
        event.stopPropagation();
        suprimirClick.current = false;
    };

    return (
        <Card padding="none" className="flex h-full min-h-0 flex-col overflow-hidden">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-hairline px-4 py-3">
                <p className="text-xs text-text-muted">
                    Cada nodo es una planificación; las líneas indican qué período continúa a cuál.
                    Arrastrá el lienzo para moverte.
                </p>
                <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                        <span className="h-px w-4 bg-accent-primary/40" aria-hidden="true" />
                        Continuidad
                    </span>
                    <div
                        role="group"
                        aria-label="Zoom del árbol"
                        className="flex items-center gap-1"
                    >
                        <button
                            type="button"
                            onClick={alejar}
                            disabled={zoom <= ZOOM_MIN}
                            aria-label="Alejar árbol"
                            title="Alejar"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-control border border-hairline text-text-subtle transition-colors hover:bg-bg-surface-secondary hover:text-text-default focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <Icon name="zoomOut" className="h-4 w-4" />
                        </button>
                        <span
                            className="w-10 text-center font-mono text-xs tabular-nums text-text-muted"
                            aria-live="polite"
                        >
                            {Math.round(zoom * 100)}%
                        </span>
                        <button
                            type="button"
                            onClick={acercar}
                            disabled={zoom >= ZOOM_MAX}
                            aria-label="Acercar árbol"
                            title="Acercar"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-control border border-hairline text-text-subtle transition-colors hover:bg-bg-surface-secondary hover:text-text-default focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <Icon name="zoomIn" className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto p-4 md:hidden">
                <div style={{ zoom }}>
                    <NodoVertical nodo={nodo} onNavigate={onNavigate} onContinuar={onContinuar} />
                </div>
            </div>

            <div
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onClickCapture={handleClickCapture}
                className={cn(
                    'scrollbar-none hidden min-h-0 flex-1 touch-none select-none overflow-auto overscroll-contain p-4 pb-6 md:block',
                    arrastrando ? 'cursor-grabbing' : 'cursor-grab',
                )}
            >
                <div className="inline-flex min-w-max items-start" style={{ zoom }}>
                    <NodoHorizontal nodo={nodo} onNavigate={onNavigate} onContinuar={onContinuar} />
                </div>
            </div>
        </Card>
    );
}
