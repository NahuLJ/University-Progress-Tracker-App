import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { LeyendaMapaCorrelativas } from './LeyendaMapaCorrelativas';
import { NodoMateriaMapa } from './NodoMateriaMapa';
import {
    MAPA,
    calcularLayout,
    calcularRutas,
    construirGrafo,
} from '../../utils/grafoCorrelativas';
import { cn } from '../../utils/cn';
import type { MateriaPlanEstudios } from '../../types/carrera.types';
import type { NodoMapa } from '../../types/correlativas.types';

interface MapaCorrelativasProps {
    materias: MateriaPlanEstudios[];
    onMateriaClick?: (materia: MateriaPlanEstudios) => void;
    onEditarProgreso?: (nodo: NodoMapa) => void;
    mostrarNota?: boolean;
    altura?: string;
    className?: string;
}

interface EstadoArrastre {
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
    movido: boolean;
}

export function MapaCorrelativas({
    materias,
    onMateriaClick,
    onEditarProgreso,
    mostrarNota = false,
    altura = 'min(70vh, 720px)',
    className,
}: MapaCorrelativasProps) {
    const [materiaEnfocada, setMateriaEnfocada] = useState<number | null>(null);
    const grafoCompleto = useMemo(() => construirGrafo(materias), [materias]);
    const materiasConRelaciones = useMemo(() => {
        const relacionadas = new Set<number>();
        for (const arista of grafoCompleto.aristas) {
            relacionadas.add(arista.desde);
            relacionadas.add(arista.hasta);
        }
        return relacionadas;
    }, [grafoCompleto]);
    const materiaEnfocadaActiva = useMemo(() => {
        if (materiaEnfocada === null) return null;
        return materiasConRelaciones.has(materiaEnfocada)
            ? materiaEnfocada
            : null;
    }, [materiaEnfocada, materiasConRelaciones]);
    const materiasVisibles = useMemo(() => {
        if (materiaEnfocadaActiva === null) return materias;

        const relacionadas = new Set<number>([materiaEnfocadaActiva]);
        for (const arista of grafoCompleto.aristas) {
            if (arista.desde === materiaEnfocadaActiva) {
                relacionadas.add(arista.hasta);
            }
            if (arista.hasta === materiaEnfocadaActiva) {
                relacionadas.add(arista.desde);
            }
        }

        return materias.filter((materia) => relacionadas.has(materia.materiaId));
    }, [grafoCompleto, materias, materiaEnfocadaActiva]);
    const grafo = useMemo(
        () =>
            materiaEnfocadaActiva === null
                ? grafoCompleto
                : construirGrafo(materiasVisibles),
        [grafoCompleto, materiaEnfocadaActiva, materiasVisibles],
    );
    const [alturas, setAlturas] = useState<Map<number, number>>(new Map());
    const layout = useMemo(() => calcularLayout(grafo, alturas), [grafo, alturas]);
    const rutas = useMemo(() => calcularRutas(grafo, layout), [grafo, layout]);
    const materiasPorId = useMemo(
        () => new Map(materias.map((materia) => [materia.materiaId, materia])),
        [materias],
    );

    const [hover, setHover] = useState<number | null>(null);
    const [arrastrando, setArrastrando] = useState(false);
    const [hayScrollHorizontal, setHayScrollHorizontal] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const arrastre = useRef<EstadoArrastre>({
        startX: 0,
        startY: 0,
        scrollLeft: 0,
        scrollTop: 0,
        movido: false,
    });

    const markerId = `mapa-arrow-${useId().replace(/:/g, '')}`;

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const actualizarScrollHorizontal = () => {
            setHayScrollHorizontal(container.scrollWidth > container.clientWidth + 1);
        };

        actualizarScrollHorizontal();
        const observer = new ResizeObserver(actualizarScrollHorizontal);
        observer.observe(container);
        if (container.firstElementChild) observer.observe(container.firstElementChild);

        return () => observer.disconnect();
    }, [grafo.nodos.length, layout.ancho]);

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const medir = () => {
            const nuevas = new Map<number, number>();
            container
                .querySelectorAll<HTMLElement>('[data-mapa-nodo]')
                .forEach((element) => {
                    const materiaId = Number(element.dataset.mapaNodo);
                    if (Number.isNaN(materiaId)) return;
                    const height = Math.ceil(element.getBoundingClientRect().height);
                    if (height > 0) nuevas.set(materiaId, height);
                });

            setAlturas((prev) => {
                const iguales =
                    prev.size === nuevas.size &&
                    [...nuevas].every(([materiaId, height]) => prev.get(materiaId) === height);
                return iguales ? prev : nuevas;
            });
        };

        medir();
        const observer = new ResizeObserver(medir);
        container
            .querySelectorAll<HTMLElement>('[data-mapa-nodo]')
            .forEach((element) => observer.observe(element));

        return () => observer.disconnect();
    }, [grafo.nodos]);

    const separadores = useMemo(() => {
        const aniosVistos = new Set<number>();
        const resultado: { anio: number; x: number }[] = [];

        for (const columna of layout.columnas) {
            if (aniosVistos.has(columna.anio)) continue;
            aniosVistos.add(columna.anio);

            if (resultado.length > 0) {
                resultado.push({
                    anio: columna.anio,
                    x: columna.x - MAPA.COL_GAP / 2,
                });
            }
        }

        return resultado;
    }, [layout]);

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;
        const element = containerRef.current;
        if (!element) return;

        const rect = element.getBoundingClientRect();
        arrastre.current = {
            startX: event.clientX - rect.left,
            startY: event.clientY - rect.top,
            scrollLeft: element.scrollLeft,
            scrollTop: element.scrollTop,
            movido: false,
        };

        const handleMove = (moveEvent: PointerEvent) => {
            const container = containerRef.current;
            if (!container) return;

            const currentRect = container.getBoundingClientRect();
            const dx = moveEvent.clientX - currentRect.left - arrastre.current.startX;
            const dy = moveEvent.clientY - currentRect.top - arrastre.current.startY;

            if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
                arrastre.current.movido = true;
                setArrastrando(true);
            }

            if (arrastre.current.movido) {
                container.scrollLeft = arrastre.current.scrollLeft - dx;
                container.scrollTop = arrastre.current.scrollTop - dy;
                moveEvent.preventDefault();
            }
        };

        const handleUp = () => {
            setArrastrando(false);
            document.removeEventListener('pointermove', handleMove);
            document.removeEventListener('pointerup', handleUp);
            document.removeEventListener('pointercancel', handleUp);
        };

        document.addEventListener('pointermove', handleMove);
        document.addEventListener('pointerup', handleUp);
        document.addEventListener('pointercancel', handleUp);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const container = containerRef.current;
        if (!container) return;

        const paso = 80;
        if (event.key === 'ArrowRight') {
            container.scrollLeft += paso;
            event.preventDefault();
        } else if (event.key === 'ArrowLeft') {
            container.scrollLeft -= paso;
            event.preventDefault();
        } else if (event.key === 'ArrowDown') {
            container.scrollTop += paso;
            event.preventDefault();
        } else if (event.key === 'ArrowUp') {
            container.scrollTop -= paso;
            event.preventDefault();
        }
    };

    const handleNodoClick = (materiaId: number) => {
        if (arrastre.current.movido) {
            arrastre.current.movido = false;
            return;
        }

        const materia = materiasPorId.get(materiaId);
        if (materia) onMateriaClick?.(materia);
    };

    const handleToggleFocus = (nodo: NodoMapa) => {
        setHover(null);
        setMateriaEnfocada((actual) =>
            actual === nodo.materiaId ? null : nodo.materiaId,
        );
    };

    if (materias.length === 0) {
        return (
            <div className="py-12 text-center text-text-muted">
                No hay materias para mostrar
            </div>
        );
    }

    return (
        <div className={cn('flex min-w-0 max-w-full flex-col', className)}>
            <LeyendaMapaCorrelativas
                grafo={grafo}
                enfocando={materiaEnfocadaActiva !== null}
                totalMaterias={materias.length}
                mostrarCompletadaEnPeriodo={grafoCompleto.nodos.some(
                    (nodo) => nodo.estado === 'CompletadaEnPeriodo',
                )}
            />

            {grafo.nodos.length === 0 ? (
                <div className="py-12 text-center text-text-muted">
                    No hay materias relacionadas para mostrar
                </div>
            ) : (
            <>
            {hayScrollHorizontal && (
                <p className="flex items-center gap-1.5 border-b border-hairline bg-bg-surface-secondary px-4 py-2 text-xs text-text-muted">
                    <svg
                        className="h-4 w-4 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.75}
                            d="M7 12h10M10 9l-3 3 3 3M14 9l3 3-3 3"
                        />
                    </svg>
                    Deslizá horizontalmente para recorrer el mapa
                </p>
            )}
            <div
                ref={containerRef}
                role="group"
                aria-label="Mapa de correlativas"
                tabIndex={0}
                onPointerDown={handlePointerDown}
                onKeyDown={handleKeyDown}
                className={cn(
                    'relative min-w-0 max-w-full overflow-x-auto overflow-y-auto scrollbar-none touch-none select-none overscroll-contain focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                    arrastrando ? 'cursor-grabbing' : 'cursor-grab',
                )}
                style={{ height: altura }}
            >
                <div
                    className="relative"
                    style={{ width: layout.ancho, height: layout.alto }}
                >
                    <svg
                        aria-hidden="true"
                        focusable="false"
                        className="pointer-events-none absolute left-0 top-0"
                        width={layout.ancho}
                        height={layout.alto}
                    >
                        <defs>
                            <marker
                                id={markerId}
                                viewBox="0 0 10 10"
                                refX="9"
                                refY="5"
                                markerWidth="6"
                                markerHeight="6"
                                orient="auto"
                            >
                                <path
                                    d="M 0 0 L 10 5 L 0 10 z"
                                    className="fill-accent-primary/60"
                                />
                            </marker>
                        </defs>

                        {grafo.aristas.map((arista) => {
                            const activa =
                                hover === null ||
                                arista.desde === hover ||
                                arista.hasta === hover;

                            return (
                                <path
                                    key={arista.id}
                                    d={rutas.get(arista.id) ?? ''}
                                    markerEnd={`url(#${markerId})`}
                                    className={cn(
                                        'mapa-arista',
                                        activa ? 'opacity-100' : 'opacity-15',
                                    )}
                                />
                            );
                        })}
                    </svg>

                    {separadores.map((separador) => (
                        <div
                            key={separador.anio}
                            className="absolute bottom-0 top-0 border-l border-hairline"
                            style={{ left: separador.x }}
                        />
                    ))}

                    {layout.columnas.map((columna) => (
                        <div
                            key={columna.key}
                            className="absolute"
                            style={{
                                left: columna.x,
                                top: MAPA.PADDING_Y,
                                width: columna.width,
                            }}
                        >
                            <p className="label">{columna.anio}° Año</p>
                            <p className="mt-0.5 font-mono text-xs text-text-muted">
                                {columna.cuatrimestre}° Cuatrimestre
                            </p>
                        </div>
                    ))}

                    {layout.nodos.map((nodo) => (
                        <NodoMateriaMapa
                            key={nodo.materiaId}
                            nodo={nodo}
                            resaltado={hover === nodo.materiaId}
                            enfocado={nodo.materiaId === materiaEnfocadaActiva}
                            mostrarNota={mostrarNota}
                            onClick={() => handleNodoClick(nodo.materiaId)}
                            onHover={setHover}
                            onFocus={
                                materiasConRelaciones.has(nodo.materiaId)
                                    ? handleToggleFocus
                                    : undefined
                            }
                            onEditarProgreso={onEditarProgreso}
                        />
                    ))}
                </div>
            </div>
            </>
            )}
        </div>
    );
}
