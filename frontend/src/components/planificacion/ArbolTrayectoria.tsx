import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { cn } from '../../utils/cn';
import { HORAS_POR_BLOQUE } from '../../types/planificacion.types';
import type { NodoTrayectoria, PeriodoPlanificacion } from '../../types/planificacion.types';

interface ArbolTrayectoriaProps {
    nodo: NodoTrayectoria;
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

function PeriodoCard({ periodo }: { periodo: PeriodoPlanificacion }) {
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
            to={`/planificacion/${periodo.periodoId}`}
            padding="sm"
            className="h-full w-full max-w-xl md:w-72 md:max-w-none md:shrink-0"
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
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-control border border-dashed border-accent-primary/50 bg-bg-surface px-3 text-xs font-medium text-accent-text transition-colors hover:border-accent-primary hover:bg-bg-surface-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page sm:h-10"
        >
            <Icon name="plus" className="h-3.5 w-3.5" />
            Continuar desde acá
        </button>
    );
}

interface NodoLayout {
    id: string;
    periodo: PeriodoPlanificacion;
    columna: number;
    fila: number;
    hijosIds: string[];
}

interface ColumnaLayout {
    key: string;
    label: string;
}

interface LayoutArbol {
    columnas: ColumnaLayout[];
    nodos: NodoLayout[];
}

interface ConectorLayout {
    id: string;
    d: string;
    x2: number;
    y2: number;
}

function clavePeriodo(periodo: PeriodoPlanificacion) {
    return `${periodo.anio}-${ORDEN_INSTANCIA[periodo.instancia] ?? 0}`;
}

function compararPeriodos(a: PeriodoPlanificacion, b: PeriodoPlanificacion) {
    if (a.anio !== b.anio) return a.anio - b.anio;
    return (ORDEN_INSTANCIA[a.instancia] ?? 0) - (ORDEN_INSTANCIA[b.instancia] ?? 0);
}

function construirLayoutArbol(nodoRaiz: NodoTrayectoria): LayoutArbol {
    if (!nodoRaiz.periodo) return { columnas: [], nodos: [] };

    const periodosPorClave = new Map<string, PeriodoPlanificacion>();
    const recolectarPeriodos = (nodo: NodoTrayectoria) => {
        if (nodo.periodo) {
            const clave = clavePeriodo(nodo.periodo);
            if (!periodosPorClave.has(clave)) {
                periodosPorClave.set(clave, nodo.periodo);
            }
        }
        nodo.hijos.forEach(recolectarPeriodos);
    };
    recolectarPeriodos(nodoRaiz);

    const periodosOrdenados = [...periodosPorClave.values()].sort(compararPeriodos);
    const columnas: ColumnaLayout[] = periodosOrdenados.map((periodo) => ({
        key: clavePeriodo(periodo),
        label: `${periodo.anio} ${periodo.instancia}`,
    }));
    const columnaPorClave = new Map(
        columnas.map((columna, indice) => [columna.key, indice]),
    );

    const filasUsadasPorColumna = new Map<number, Set<number>>();
    const ocuparFila = (columna: number, fila: number) => {
        const usadas = filasUsadasPorColumna.get(columna) ?? new Set<number>();
        usadas.add(fila);
        filasUsadasPorColumna.set(columna, usadas);
    };

    let siguienteFilaHoja = 0;
    const nodos: NodoLayout[] = [];

    const construirNodo = (actual: NodoTrayectoria): NodoLayout | null => {
        if (!actual.periodo) return null;
        const periodo = actual.periodo;
        const id = String(periodo.periodoId);
        const columna = columnaPorClave.get(clavePeriodo(periodo)) ?? 0;
        const hijos = ordenarHijos(actual.hijos)
            .map(construirNodo)
            .filter((hijo): hijo is NodoLayout => hijo !== null);

        let fila: number;
        if (hijos.length === 0) {
            fila = siguienteFilaHoja;
            siguienteFilaHoja += 1;
            while (filasUsadasPorColumna.get(columna)?.has(fila)) {
                fila = siguienteFilaHoja;
                siguienteFilaHoja += 1;
            }
        } else {
            fila = Math.round((hijos[0].fila + hijos[hijos.length - 1].fila) / 2);
            while (filasUsadasPorColumna.get(columna)?.has(fila)) {
                fila += 1;
            }
        }
        ocuparFila(columna, fila);

        const layout: NodoLayout = {
            id,
            periodo,
            columna,
            fila,
            hijosIds: hijos.map((hijo) => hijo.id),
        };
        nodos.push(layout);
        return layout;
    };

    construirNodo(nodoRaiz);

    const filasUsadas = [...new Set(nodos.map((nodo) => nodo.fila))].sort((a, b) => a - b);
    const filaCompacta = new Map(filasUsadas.map((fila, indice) => [fila, indice]));
    const nodosOrdenados = nodos
        .map((nodo) => ({ ...nodo, fila: filaCompacta.get(nodo.fila) ?? nodo.fila }))
        .sort((a, b) => a.columna - b.columna || a.fila - b.fila);

    return { columnas, nodos: nodosOrdenados };
}

function construirArbolLineal(
    cadena: NodoTrayectoria[],
    nodoOriginal: NodoTrayectoria,
): NodoTrayectoria {
    if (cadena.length === 0) return nodoOriginal;
    if (cadena.length === 1) return { periodo: cadena[0].periodo, hijos: [] };

    const ultimo = cadena[cadena.length - 1];
    let lineal: NodoTrayectoria = { periodo: ultimo.periodo, hijos: [] };
    for (let i = cadena.length - 2; i >= 0; i -= 1) {
        lineal = { periodo: cadena[i].periodo, hijos: [lineal] };
    }
    return lineal;
}

function generarCaminos(nodo: NodoTrayectoria): NodoTrayectoria[][] {
    if (!nodo.periodo) return [];

    const hijos = ordenarHijos(nodo.hijos);
    if (hijos.length === 0) return [[nodo]];

    const caminos: NodoTrayectoria[][] = [];
    for (const hijo of hijos) {
        for (const caminoHijo of generarCaminos(hijo)) {
            caminos.push([nodo, ...caminoHijo]);
        }
    }
    return caminos;
}

function CadenaMovil({
    nodo,
    onContinuar,
}: {
    nodo: NodoTrayectoria;
    onContinuar: (periodoId?: number) => void;
}) {
    const caminos = generarCaminos(nodo);
    const [caminoActivo, setCaminoActivo] = useState(0);
    const indiceSeguro = caminos.length === 0 ? 0 : Math.min(caminoActivo, caminos.length - 1);
    const cadena = caminos[indiceSeguro] ?? [];

    return (
        <div className="mx-auto w-full max-w-xl space-y-4" aria-label="Caminos de planificaciones">
            {caminos.length > 1 && (
                <div
                    className="scrollbar-none w-full max-w-full min-w-0 touch-pan-x overflow-x-auto overscroll-x-contain"
                    role="tablist"
                    aria-label="Caminos de la trayectoria"
                >
                    <div className="flex w-max min-w-max gap-2">
                        {caminos.map((camino, indice) => (
                            <button
                                key={camino.map((item) => item.periodo?.periodoId ?? 0).join('-')}
                                type="button"
                                role="tab"
                                aria-selected={indiceSeguro === indice}
                                onClick={() => setCaminoActivo(indice)}
                                onKeyDown={(event) => {
                                    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                                    event.preventDefault();
                                    const direction = event.key === 'ArrowRight' ? 1 : -1;
                                    const siguiente = (indice + direction + caminos.length) % caminos.length;
                                    setCaminoActivo(siguiente);
                                    event.currentTarget.parentElement
                                        ?.querySelectorAll<HTMLButtonElement>('button')
                                        [siguiente]?.focus();
                                }}
                                className={cn(
                                    'inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-control border px-3 text-sm font-medium transition-colors',
                                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text',
                                    indiceSeguro === indice
                                        ? 'border-accent-primary bg-accent-primary/15 text-accent-text'
                                        : 'border-hairline bg-bg-surface text-text-subtle hover:text-text-default',
                                )}
                            >
                                Camino {indice + 1}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="space-y-0" role="tabpanel" aria-label={`Camino ${indiceSeguro + 1}`}>
                {cadena.map((item, indice) => {
                    const periodo = item.periodo;
                    if (!periodo) return null;

                    return (
                        <div key={periodo.periodoId}>
                            <PeriodoCard periodo={periodo} />
                            {indice < cadena.length - 1 && (
                                <div className="flex flex-col items-center py-2" aria-hidden="true">
                                    <span className="h-5 w-px bg-accent-primary/40" />
                                    <Icon name="chevronRight" className="h-4 w-4 rotate-90 text-accent-text" />
                                </div>
                            )}
                            {indice === cadena.length - 1 && (
                                <div className="flex justify-center pt-3">
                                    <BotonContinuar
                                        periodo={periodo}
                                        onClick={() => onContinuar(periodo.periodoId)}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;
const ZOOM_PASO = 0.25;

export function ArbolTrayectoria({ nodo, onContinuar }: ArbolTrayectoriaProps) {
    const [zoom, setZoom] = useState(1);
    const caminos = useMemo(() => generarCaminos(nodo), [nodo]);
    const [caminoActivo, setCaminoActivo] = useState<number | 'completo'>('completo');
    const canvasRef = useRef<HTMLDivElement>(null);
    const innerRef = useRef<HTMLDivElement>(null);
    const arrastre = useRef({
        startX: 0,
        startY: 0,
        scrollLeft: 0,
        scrollTop: 0,
        movido: false,
    });
    const suprimirClick = useRef(false);
    const [arrastrando, setArrastrando] = useState(false);
    const [conectores, setConectores] = useState<ConectorLayout[]>([]);
    const [dimensiones, setDimensiones] = useState({ ancho: 0, alto: 0 });

    const indiceSeguro = caminoActivo === 'completo'
        ? 0
        : caminos.length === 0
            ? 0
            : Math.min(caminoActivo, caminos.length - 1);
    const mostrandoCompleto = caminoActivo === 'completo';
    const cadenaActiva = useMemo(
        () => caminos[indiceSeguro] ?? [],
        [caminos, indiceSeguro],
    );
    const nodoLineal = useMemo(
        () => (mostrandoCompleto ? nodo : construirArbolLineal(cadenaActiva, nodo)),
        [mostrandoCompleto, nodo, cadenaActiva],
    );
    const layout = useMemo(() => construirLayoutArbol(nodoLineal), [nodoLineal]);

    useLayoutEffect(() => {
        const medir = () => {
            const inner = innerRef.current;
            if (!inner) return;

            const rects = new Map<string, { x: number; y: number; w: number; h: number }>();
            inner.querySelectorAll<HTMLElement>('[data-nodo-id]').forEach((elemento) => {
                const id = elemento.dataset.nodoId;
                if (!id) return;
                rects.set(id, {
                    x: elemento.offsetLeft,
                    y: elemento.offsetTop,
                    w: elemento.offsetWidth,
                    h: elemento.offsetHeight,
                });
            });

            const nuevosConectores: ConectorLayout[] = [];
            for (const item of layout.nodos) {
                const origen = rects.get(item.id);
                if (!origen) continue;
                for (const hijoId of item.hijosIds) {
                    const destino = rects.get(hijoId);
                    if (!destino) continue;
                    const x1 = origen.x + origen.w;
                    const y1 = origen.y + origen.h / 2;
                    const x2 = destino.x;
                    const y2 = destino.y + destino.h / 2;
                    const medio = x1 + Math.max(24, (x2 - x1) / 2);
                    nuevosConectores.push({
                        id: `${item.id}-${hijoId}`,
                        d: `M ${x1} ${y1} H ${medio} V ${y2} H ${x2}`,
                        x2,
                        y2,
                    });
                }
            }

            setConectores((previos) => (
                JSON.stringify(previos) === JSON.stringify(nuevosConectores)
                    ? previos
                    : nuevosConectores
            ));
            const ancho = inner.offsetWidth;
            const alto = inner.offsetHeight;
            setDimensiones((previas) => (
                previas.ancho === ancho && previas.alto === alto
                    ? previas
                    : { ancho, alto }
            ));
        };

        medir();
        const inner = innerRef.current;
        if (!inner) return;

        const observer = new ResizeObserver(medir);
        observer.observe(inner);
        inner.querySelectorAll<HTMLElement>('[data-nodo-id]').forEach((elemento) => {
            observer.observe(elemento);
        });
        window.addEventListener('resize', medir);

        return () => {
            observer.disconnect();
            window.removeEventListener('resize', medir);
        };
    }, [layout]);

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
            <div className="flex shrink-0 flex-col gap-2 border-b border-hairline px-4 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between md:py-2.5">
                <p className="min-w-0 flex-1 text-xs text-text-muted">
                    <span className="md:hidden">Abrí cada período o continuá la cadena desde el último nodo.</span>
                    <span className="hidden md:inline">Cada nodo es una planificación; las líneas indican qué período continúa a cuál. Arrastrá el lienzo para moverte.</span>
                </p>
                <div className="hidden items-center gap-3 md:flex">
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
                            className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-hairline text-text-subtle transition-colors hover:bg-bg-surface-secondary hover:text-text-default focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10 sm:w-10 disabled:cursor-not-allowed disabled:opacity-40"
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
                            className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-hairline text-text-subtle transition-colors hover:bg-bg-surface-secondary hover:text-text-default focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10 sm:w-10 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <Icon name="zoomIn" className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            {caminos.length > 1 && (
                <div className="hidden shrink-0 border-b border-hairline px-4 py-2 md:block">
                    <div className="scrollbar-none overflow-x-auto" role="tablist" aria-label="Caminos de la trayectoria">
                        <div className="flex min-w-max gap-2">
                            <button
                                type="button"
                                role="tab"
                                aria-selected={mostrandoCompleto}
                                onClick={() => setCaminoActivo('completo')}
                                onKeyDown={(event) => {
                                    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                                    event.preventDefault();
                                    const botones = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button');
                                    if (!botones || botones.length === 0) return;
                                    const siguiente = mostrandoCompleto
                                        ? (event.key === 'ArrowRight' ? 1 : botones.length - 1)
                                        : Array.from(botones).indexOf(event.currentTarget) + (event.key === 'ArrowRight' ? 1 : -1);
                                    const siguienteSeguro = (siguiente + botones.length) % botones.length;
                                    if (siguienteSeguro === 0) setCaminoActivo('completo');
                                    else setCaminoActivo(siguienteSeguro - 1);
                                    botones[siguienteSeguro]?.focus();
                                }}
                                className={cn(
                                    'inline-flex h-11 items-center justify-center rounded-control border px-3 text-sm font-medium transition-colors sm:h-10',
                                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text',
                                    mostrandoCompleto
                                        ? 'border-accent-primary bg-accent-primary/15 text-accent-text'
                                        : 'border-hairline bg-bg-surface text-text-subtle hover:text-text-default',
                                )}
                            >
                                Árbol completo
                            </button>
                            {caminos.map((camino, indice) => (
                                <button
                                    key={camino.map((item) => item.periodo?.periodoId ?? 0).join('-')}
                                    type="button"
                                    role="tab"
                                    aria-selected={!mostrandoCompleto && indiceSeguro === indice}
                                    onClick={() => setCaminoActivo(indice)}
                                    onKeyDown={(event) => {
                                        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                                        event.preventDefault();
                                        const botones = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button');
                                        if (!botones || botones.length === 0) return;
                                        const actual = Array.from(botones).indexOf(event.currentTarget);
                                        const siguiente = (actual + (event.key === 'ArrowRight' ? 1 : -1) + botones.length) % botones.length;
                                        if (siguiente === 0) setCaminoActivo('completo');
                                        else setCaminoActivo(siguiente - 1);
                                        botones[siguiente]?.focus();
                                    }}
                                    className={cn(
                                        'inline-flex h-11 items-center justify-center rounded-control border px-3 text-sm font-medium transition-colors sm:h-10',
                                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text',
                                        !mostrandoCompleto && indiceSeguro === indice
                                            ? 'border-accent-primary bg-accent-primary/15 text-accent-text'
                                            : 'border-hairline bg-bg-surface text-text-subtle hover:text-text-default',
                                    )}
                                >
                                    Camino {indice + 1}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:hidden">
                <CadenaMovil nodo={nodo} onContinuar={onContinuar} />
            </div>

            <div
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onClickCapture={handleClickCapture}
                className={cn(
                    'scrollbar-none hidden min-h-0 flex-1 touch-none select-none overflow-auto overscroll-contain p-4 md:block',
                    arrastrando ? 'cursor-grabbing' : 'cursor-grab',
                )}
            >
                <div ref={innerRef} className="relative isolate inline-block min-w-max" style={{ zoom }}>
                    <div
                        className="relative z-20 grid items-start"
                        style={{
                            gridTemplateColumns: `repeat(${layout.columnas.length}, 18rem)`,
                            columnGap: '12rem',
                            rowGap: '2rem',
                        }}
                    >
                        {layout.columnas.map((columna, indice) => (
                            <div
                                key={columna.key}
                                style={{ gridColumn: indice + 1, gridRow: 1 }}
                                className="self-end border-b border-hairline pb-2 text-xs font-medium text-text-muted"
                            >
                                {columna.label}
                            </div>
                        ))}
                        {layout.nodos.map((item) => (
                            <div
                                key={item.id}
                                data-nodo-id={item.id}
                                style={{ gridColumn: item.columna + 1, gridRow: item.fila + 2 }}
                                className="relative self-center"
                            >
                                <PeriodoCard periodo={item.periodo} />
                                <div className="absolute left-full top-1/2 z-30 -translate-y-1/2 pl-3">
                                    <BotonContinuar
                                        periodo={item.periodo}
                                        onClick={() => onContinuar(item.periodo.periodoId)}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                    {dimensiones.ancho > 0 && (
                        <svg
                            aria-hidden="true"
                            className="pointer-events-none absolute left-0 top-0 -z-10 overflow-visible text-accent-primary/35"
                            width={dimensiones.ancho}
                            height={dimensiones.alto}
                            viewBox={`0 0 ${dimensiones.ancho} ${dimensiones.alto}`}
                        >
                            {conectores.map((conector) => (
                                <g key={conector.id}>
                                    <path
                                        d={conector.d}
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={1}
                                    />
                                    <circle
                                        cx={conector.x2}
                                        cy={conector.y2}
                                        r={3}
                                        fill="currentColor"
                                    />
                                </g>
                            ))}
                        </svg>
                    )}
                </div>
            </div>
        </Card>
    );
}
