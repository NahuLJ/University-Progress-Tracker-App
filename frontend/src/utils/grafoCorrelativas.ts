import type { MateriaPlanEstudios } from '../types/carrera.types';
import type {
    AristaMapa,
    ColumnaMapa,
    EstadoMapa,
    GrafoMapa,
    LayoutMapa,
    NodoMapa,
    NodoPosicionado,
} from '../types/correlativas.types';

export const MAPA = {
    CARD_W: 224,
    CARD_H: 104,
    COL_GAP: 88,
    ROW_GAP: 36,
    LANE_SPACING: 16,
    PADDING_X: 32,
    PADDING_Y: 32,
    HEADER_H: 56,
} as const;

interface CruceCarril {
    aristaId: string;
    idealY: number;
}

interface GapColumna {
    height: number;
    cruces: CruceCarril[];
}

interface PuntoRuta {
    x: number;
    y: number;
}

export function normalizarEstado(estado?: string | null): EstadoMapa {
    if (
        estado === 'Completada' ||
        estado === 'CompletadaEnPeriodo' ||
        estado === 'En Proceso'
    ) {
        return estado;
    }
    return 'Pendiente';
}

export function construirGrafo(materias: MateriaPlanEstudios[]): GrafoMapa {
    const nodos: NodoMapa[] = materias.map((materia) => ({
        materiaId: materia.materiaId,
        nombre: materia.nombre,
        codigo: materia.codigo,
        creditos: materia.creditos,
        anio: materia.anio,
        cuatrimestre: materia.cuatrimestre,
        orden: materia.orden,
        estado: normalizarEstado(
            materia.estadoSimulado ?? materia.estadoUsuario,
        ),
        periodoCompletado: materia.periodoCompletado ?? null,
        nota: materia.nota,
        tipoAprobacion: materia.tipoAprobacion,
    }));

    const ids = new Set(nodos.map((nodo) => nodo.materiaId));
    const aristas = new Map<string, AristaMapa>();
    let faltantes = 0;

    for (const materia of materias) {
        for (const correlativa of materia.correlativas ?? []) {
            const desde = correlativa.materiaCorrelativaId;
            const hasta = materia.materiaId;

            if (desde === hasta) continue;
            if (!ids.has(desde)) {
                faltantes++;
                continue;
            }

            const id = `${desde}->${hasta}`;
            if (!aristas.has(id)) {
                aristas.set(id, { id, desde, hasta });
            }
        }
    }

    const columnasMap = new Map<string, ColumnaMapa>();
    for (const nodo of nodos) {
        const key = `${nodo.anio}-${nodo.cuatrimestre}`;
        if (!columnasMap.has(key)) {
            columnasMap.set(key, {
                key,
                anio: nodo.anio,
                cuatrimestre: nodo.cuatrimestre,
                nodos: [],
            });
        }
        columnasMap.get(key)!.nodos.push(nodo);
    }

    const columnas = [...columnasMap.values()]
        .sort((a, b) => a.anio - b.anio || a.cuatrimestre - b.cuatrimestre)
        .map((columna) => ({
            ...columna,
            nodos: [...columna.nodos].sort(
                (a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre),
            ),
        }));

    return {
        nodos,
        aristas: [...aristas.values()],
        columnas,
        faltantes,
    };
}

export function calcularLayout(
    grafo: GrafoMapa,
    alturas?: Map<number, number>,
): LayoutMapa {
    const columnas = grafo.columnas.map((columna) => ({
        ...columna,
        nodos: [...columna.nodos],
    }));
    const alturaNodo = (materiaId: number) =>
        alturas?.get(materiaId) ?? MAPA.CARD_H;

    const indiceY = new Map<number, number>();
    columnas.forEach((columna) =>
        columna.nodos.forEach((nodo, indice) => indiceY.set(nodo.materiaId, indice)),
    );

    const entrantes = new Map<number, number[]>();
    const salientes = new Map<number, number[]>();
    for (const arista of grafo.aristas) {
        if (!entrantes.has(arista.hasta)) entrantes.set(arista.hasta, []);
        entrantes.get(arista.hasta)!.push(arista.desde);

        if (!salientes.has(arista.desde)) salientes.set(arista.desde, []);
        salientes.get(arista.desde)!.push(arista.hasta);
    }

    const barrer = (
        cols: ColumnaMapa[],
        adyacencia: Map<number, number[]>,
    ) => {
        for (const columna of cols) {
            const ordenados = columna.nodos
                .map((nodo, indice) => {
                    const vecinos = adyacencia.get(nodo.materiaId) ?? [];
                    const valores = vecinos
                        .map((id) => indiceY.get(id))
                        .filter((valor): valor is number => valor !== undefined);
                    const barycenter = valores.length
                        ? valores.reduce((acc, valor) => acc + valor, 0) / valores.length
                        : indice;
                    return { nodo, barycenter, indice };
                })
                .sort(
                    (a, b) => a.barycenter - b.barycenter || a.indice - b.indice,
                )
                .map((item) => item.nodo);

            columna.nodos = ordenados;
            columna.nodos.forEach((nodo, indice) => indiceY.set(nodo.materiaId, indice));
        }
    };

    barrer(columnas, entrantes);
    barrer([...columnas].reverse(), salientes);
    barrer(columnas, entrantes);

    const xColumna = (indice: number) =>
        MAPA.PADDING_X + indice * (MAPA.CARD_W + MAPA.COL_GAP);
    const yInicio = MAPA.PADDING_Y + MAPA.HEADER_H;
    const columnaDeMateria = new Map<number, number>();
    const alturaPorMateria = new Map<number, number>();

    columnas.forEach((columna, indiceColumna) => {
        columna.nodos.forEach((nodo) => {
            columnaDeMateria.set(nodo.materiaId, indiceColumna);
            alturaPorMateria.set(nodo.materiaId, alturaNodo(nodo.materiaId));
        });
    });

    const alturasBase = columnas.map((columna) =>
        columna.nodos.reduce(
            (total, nodo, indice) =>
                total +
                alturaPorMateria.get(nodo.materiaId)! +
                (indice < columna.nodos.length - 1 ? MAPA.ROW_GAP : 0),
            0,
        ),
    );
    const maxBase = Math.max(...alturasBase, 0);
    const posicionesBase = new Map<
        number,
        { x: number; y: number; height: number }
    >();

    columnas.forEach((columna, indiceColumna) => {
        const x = xColumna(indiceColumna);
        let y = yInicio + (maxBase - alturasBase[indiceColumna]) / 2;
        columna.nodos.forEach((nodo) => {
            const height = alturaPorMateria.get(nodo.materiaId)!;
            posicionesBase.set(nodo.materiaId, { x, y, height });
            y += height + MAPA.ROW_GAP;
        });
    });

    const crucesPorColumna: CruceCarril[][][] = columnas.map((columna) =>
        Array.from(
            { length: columna.nodos.length + 1 },
            (): CruceCarril[] => [],
        ),
    );

    for (const arista of grafo.aristas) {
        const indiceDesde = columnaDeMateria.get(arista.desde);
        const indiceHasta = columnaDeMateria.get(arista.hasta);
        const desde = posicionesBase.get(arista.desde);
        const hasta = posicionesBase.get(arista.hasta);
        if (
            indiceDesde === undefined ||
            indiceHasta === undefined ||
            !desde ||
            !hasta ||
            indiceHasta <= indiceDesde + 1
        ) {
            continue;
        }

        const xCentroDesde = desde.x + MAPA.CARD_W / 2;
        const xCentroHasta = hasta.x + MAPA.CARD_W / 2;
        const yCentroDesde = desde.y + desde.height / 2;
        const yCentroHasta = hasta.y + hasta.height / 2;

        for (
            let indiceColumna = indiceDesde + 1;
            indiceColumna < indiceHasta;
            indiceColumna++
        ) {
            const columna = columnas[indiceColumna];
            const xCentroColumna = xColumna(indiceColumna) + MAPA.CARD_W / 2;
            const proporcion =
                xCentroHasta === xCentroDesde
                    ? 0.5
                    : (xCentroColumna - xCentroDesde) /
                      (xCentroHasta - xCentroDesde);
            const idealY =
                yCentroDesde + proporcion * (yCentroHasta - yCentroDesde);

            let mejorGap = 0;
            let mejorDistancia = Number.POSITIVE_INFINITY;
            for (let gap = 0; gap <= columna.nodos.length; gap++) {
                let candidato: number;
                if (gap === 0) {
                    const primero = posicionesBase.get(columna.nodos[0].materiaId)!;
                    candidato = primero.y - MAPA.ROW_GAP / 2;
                } else if (gap === columna.nodos.length) {
                    const ultimo = posicionesBase.get(
                        columna.nodos[columna.nodos.length - 1].materiaId,
                    )!;
                    candidato =
                        ultimo.y + ultimo.height + MAPA.ROW_GAP / 2;
                } else {
                    const anterior = posicionesBase.get(
                        columna.nodos[gap - 1].materiaId,
                    )!;
                    const siguiente = posicionesBase.get(
                        columna.nodos[gap].materiaId,
                    )!;
                    candidato =
                        (anterior.y + anterior.height + siguiente.y) / 2;
                }

                const distancia = Math.abs(candidato - idealY);
                if (distancia < mejorDistancia) {
                    mejorDistancia = distancia;
                    mejorGap = gap;
                }
            }

            crucesPorColumna[indiceColumna][mejorGap].push({
                aristaId: arista.id,
                idealY,
            });
        }
    }

    const gapsPorColumna: GapColumna[][] = columnas.map(
        (columna, indiceColumna) =>
            crucesPorColumna[indiceColumna].map((cruces, gap) => {
                const esExterno =
                    gap === 0 || gap === columna.nodos.length;
                const ordenados = [...cruces].sort(
                    (a, b) =>
                        a.idealY - b.idealY ||
                        a.aristaId.localeCompare(b.aristaId),
                );
                const cantidad = ordenados.length;
                let height: number;
                if (esExterno) {
                    height =
                        cantidad > 0
                            ? (cantidad + 1) * MAPA.LANE_SPACING
                            : 0;
                } else {
                    height = Math.max(
                        MAPA.ROW_GAP,
                        cantidad > 0
                            ? (cantidad + 1) * MAPA.LANE_SPACING
                            : MAPA.ROW_GAP,
                    );
                }
                return { height, cruces: ordenados };
            }),
    );

    const alturasColumnas = columnas.map((columna, indiceColumna) => {
        const alturaGaps = gapsPorColumna[indiceColumna].reduce(
            (total, gap) => total + gap.height,
            0,
        );
        return (
            alturaGaps +
            columna.nodos.reduce(
                (total, nodo) =>
                    total + alturaPorMateria.get(nodo.materiaId)!,
                0,
            )
        );
    });
    const maxAltoColumna = Math.max(...alturasColumnas, 0);
    const alto = MAPA.PADDING_Y * 2 + MAPA.HEADER_H + maxAltoColumna;

    const nodos: NodoPosicionado[] = [];
    const carriles = new Map<string, Map<number, number>>();
    const columnasPosicionadas = columnas.map((columna, indiceColumna) => {
        const x = xColumna(indiceColumna);
        const offset = (maxAltoColumna - alturasColumnas[indiceColumna]) / 2;
        let cursorY = yInicio + offset;
        const gaps = gapsPorColumna[indiceColumna];

        gaps.forEach((gap, indiceGap) => {
            const gapTop = cursorY;
            const cantidad = gap.cruces.length;
            if (cantidad > 0) {
                gap.cruces.forEach((cruce, indiceCruce) => {
                    const laneY =
                        gapTop +
                        (gap.height * (indiceCruce + 1)) / (cantidad + 1);
                    let mapa = carriles.get(cruce.aristaId);
                    if (!mapa) {
                        mapa = new Map<number, number>();
                        carriles.set(cruce.aristaId, mapa);
                    }
                    mapa.set(indiceColumna, laneY);
                });
            }
            cursorY += gap.height;

            if (indiceGap < columna.nodos.length) {
                const nodo = columna.nodos[indiceGap];
                const height = alturaPorMateria.get(nodo.materiaId)!;
                nodos.push({
                    ...nodo,
                    x,
                    y: cursorY,
                    width: MAPA.CARD_W,
                    height,
                });
                cursorY += height;
            }
        });

        return {
            key: columna.key,
            anio: columna.anio,
            cuatrimestre: columna.cuatrimestre,
            x,
            width: MAPA.CARD_W,
        };
    });

    const ancho =
        MAPA.PADDING_X * 2 +
        columnas.length * MAPA.CARD_W +
        Math.max(columnas.length - 1, 0) * MAPA.COL_GAP;

    return {
        nodos,
        columnas: columnasPosicionadas,
        ancho,
        alto,
        carriles,
    };
}

function limpiarPuntosRuta(puntos: PuntoRuta[]): PuntoRuta[] {
    const unicos: PuntoRuta[] = [];
    for (const punto of puntos) {
        const ultimo = unicos[unicos.length - 1];
        if (!ultimo || ultimo.x !== punto.x || ultimo.y !== punto.y) {
            unicos.push(punto);
        }
    }
    if (unicos.length < 3) return unicos;

    const limpios: PuntoRuta[] = [];
    for (const punto of unicos) {
        if (limpios.length >= 2) {
            const anterior = limpios[limpios.length - 2];
            const ultimo = limpios[limpios.length - 1];
            if (
                (anterior.x === ultimo.x && ultimo.x === punto.x) ||
                (anterior.y === ultimo.y && ultimo.y === punto.y)
            ) {
                limpios[limpios.length - 1] = punto;
                continue;
            }
        }
        limpios.push(punto);
    }
    return limpios;
}

function pathOrtogonal(puntos: PuntoRuta[], radio = 14): string {
    const limpios = limpiarPuntosRuta(puntos);
    if (limpios.length === 0) return '';
    if (limpios.length === 1) {
        return `M ${limpios[0].x} ${limpios[0].y}`;
    }

    const partes: string[] = [`M ${limpios[0].x} ${limpios[0].y}`];
    for (let indice = 1; indice < limpios.length - 1; indice++) {
        const anterior = limpios[indice - 1];
        const actual = limpios[indice];
        const siguiente = limpios[indice + 1];
        const dxAnterior = anterior.x - actual.x;
        const dyAnterior = anterior.y - actual.y;
        const dxSiguiente = siguiente.x - actual.x;
        const dySiguiente = siguiente.y - actual.y;
        const distAnterior = Math.hypot(dxAnterior, dyAnterior);
        const distSiguiente = Math.hypot(dxSiguiente, dySiguiente);
        if (distAnterior === 0 || distSiguiente === 0) {
            partes.push(`L ${actual.x} ${actual.y}`);
            continue;
        }

        const radioEfectivo = Math.min(
            radio,
            distAnterior / 2,
            distSiguiente / 2,
        );
        const antes = {
            x: actual.x + (dxAnterior / distAnterior) * radioEfectivo,
            y: actual.y + (dyAnterior / distAnterior) * radioEfectivo,
        };
        const despues = {
            x: actual.x + (dxSiguiente / distSiguiente) * radioEfectivo,
            y: actual.y + (dySiguiente / distSiguiente) * radioEfectivo,
        };
        partes.push(`L ${antes.x} ${antes.y}`);
        partes.push(`Q ${actual.x} ${actual.y} ${despues.x} ${despues.y}`);
    }

    const ultimo = limpios[limpios.length - 1];
    partes.push(`L ${ultimo.x} ${ultimo.y}`);
    return partes.join(' ');
}

export function calcularRutas(
    grafo: GrafoMapa,
    layout: LayoutMapa,
): Map<string, string> {
    const posiciones = new Map(
        layout.nodos.map((nodo) => [nodo.materiaId, nodo]),
    );
    const aristasPorId = new Map(
        grafo.aristas.map((arista) => [arista.id, arista]),
    );
    const salientes = new Map<number, string[]>();
    const entrantes = new Map<number, string[]>();

    for (const arista of grafo.aristas) {
        if (!salientes.has(arista.desde)) salientes.set(arista.desde, []);
        salientes.get(arista.desde)!.push(arista.id);
        if (!entrantes.has(arista.hasta)) entrantes.set(arista.hasta, []);
        entrantes.get(arista.hasta)!.push(arista.id);
    }

    const salidaY = new Map<string, number>();
    const entradaY = new Map<string, number>();
    const asignar = (
        agrupadas: Map<number, string[]>,
        destino: Map<string, number>,
        obtenerYVecino: (aristaId: string) => number,
    ) => {
        for (const [materiaId, aristaIds] of agrupadas) {
            const nodo = posiciones.get(materiaId);
            if (!nodo) continue;

            const ordenadas = [...aristaIds].sort(
                (a, b) => obtenerYVecino(a) - obtenerYVecino(b),
            );
            const margen = Math.min(18, Math.max(10, nodo.height * 0.12));
            const rango = Math.max(0, nodo.height - margen * 2);
            ordenadas.forEach((aristaId, indice) => {
                const y =
                    nodo.y +
                    margen +
                    (rango * (indice + 1)) / (ordenadas.length + 1);
                destino.set(aristaId, y);
            });
        }
    };

    asignar(salientes, salidaY, (aristaId) => {
        const arista = aristasPorId.get(aristaId);
        const vecino = arista ? posiciones.get(arista.hasta) : undefined;
        return vecino ? vecino.y + vecino.height / 2 : 0;
    });
    asignar(entrantes, entradaY, (aristaId) => {
        const arista = aristasPorId.get(aristaId);
        const vecino = arista ? posiciones.get(arista.desde) : undefined;
        return vecino ? vecino.y + vecino.height / 2 : 0;
    });

    const indicePorX = new Map<number, number>();
    layout.columnas.forEach((columna, indice) =>
        indicePorX.set(columna.x, indice),
    );
    const columnaDeMateria = new Map<number, number>();
    layout.nodos.forEach((nodo) => {
        const indice = indicePorX.get(nodo.x);
        if (indice !== undefined) columnaDeMateria.set(nodo.materiaId, indice);
    });

    const usosGap = new Map<number, string[]>();
    for (const arista of grafo.aristas) {
        const desde = columnaDeMateria.get(arista.desde);
        const hasta = columnaDeMateria.get(arista.hasta);
        if (desde === undefined || hasta === undefined || hasta <= desde) {
            continue;
        }
        for (let gap = desde; gap < hasta; gap++) {
            if (!usosGap.has(gap)) usosGap.set(gap, []);
            usosGap.get(gap)!.push(arista.id);
        }
    }

    const xPorGap = new Map<number, Map<string, number>>();
    for (const [gap, aristaIds] of usosGap) {
        const inicio =
            layout.columnas[gap].x + layout.columnas[gap].width;
        const fin = layout.columnas[gap + 1].x;
        const margen = 12;
        const disponible = Math.max(fin - inicio - margen * 2, 0);
        const ordenadas = [...aristaIds].sort((a, b) => a.localeCompare(b));
        const mapa = new Map<string, number>();
        ordenadas.forEach((aristaId, indice) => {
            const x =
                inicio +
                margen +
                (disponible * (indice + 1)) / (ordenadas.length + 1);
            mapa.set(aristaId, x);
        });
        xPorGap.set(gap, mapa);
    }

    const rutas = new Map<string, string>();
    for (const arista of grafo.aristas) {
        const desde = posiciones.get(arista.desde);
        const hasta = posiciones.get(arista.hasta);
        if (!desde || !hasta) continue;

        const yDesde = salidaY.get(arista.id);
        const yHasta = entradaY.get(arista.id);
        const indiceDesde = columnaDeMateria.get(arista.desde);
        const indiceHasta = columnaDeMateria.get(arista.hasta);
        const carrilesArista = layout.carriles.get(arista.id);

        let esRutaOrtogonal =
            indiceDesde !== undefined &&
            indiceHasta !== undefined &&
            indiceHasta > indiceDesde;

        if (esRutaOrtogonal) {
            for (let gap = indiceDesde!; gap < indiceHasta!; gap++) {
                if (!xPorGap.get(gap)?.has(arista.id)) {
                    esRutaOrtogonal = false;
                    break;
                }
            }
        }
        if (esRutaOrtogonal) {
            for (let col = indiceDesde! + 1; col < indiceHasta!; col++) {
                if (!carrilesArista?.has(col)) {
                    esRutaOrtogonal = false;
                    break;
                }
            }
        }

        if (!esRutaOrtogonal) {
            rutas.set(arista.id, pathArista(desde, hasta, yDesde, yHasta));
            continue;
        }

        const puntos: PuntoRuta[] = [];
        const agregar = (x: number, y: number) => {
            const ultimo = puntos[puntos.length - 1];
            if (ultimo && ultimo.x === x && ultimo.y === y) return;
            puntos.push({ x, y });
        };

        let actualY = yDesde ?? desde.y + desde.height / 2;
        agregar(desde.x + desde.width, actualY);

        for (let gap = indiceDesde!; gap < indiceHasta!; gap++) {
            const xRuta = xPorGap.get(gap)!.get(arista.id)!;
            agregar(xRuta, actualY);

            const siguienteY =
                gap + 1 < indiceHasta!
                    ? carrilesArista!.get(gap + 1)!
                    : (yHasta ?? hasta.y + hasta.height / 2);
            if (siguienteY !== actualY) {
                agregar(xRuta, siguienteY);
                actualY = siguienteY;
            }

            if (gap + 1 < indiceHasta!) {
                const columnaSiguiente = layout.columnas[gap + 1];
                agregar(
                    columnaSiguiente.x + columnaSiguiente.width,
                    actualY,
                );
            } else {
                agregar(hasta.x, actualY);
            }
        }

        rutas.set(arista.id, pathOrtogonal(puntos));
    }

    return rutas;
}

export function pathArista(
    desde: NodoPosicionado,
    hasta: NodoPosicionado,
    yDesde?: number,
    yHasta?: number,
): string {
    const x1 = desde.x + desde.width;
    const y1 = yDesde ?? desde.y + desde.height / 2;
    const x2 = hasta.x;
    const y2 = yHasta ?? hasta.y + hasta.height / 2;
    const delta = Math.max(32, Math.min(64, (x2 - x1) / 2));

    if (x2 <= x1 + 8) {
        const midY =
            Math.max(y1, y2) + Math.max(desde.height, hasta.height) / 2 + 24;
        return `M ${x1} ${y1} C ${x1 + 48} ${midY}, ${x2 - 48} ${midY}, ${x2} ${y2}`;
    }

    return `M ${x1} ${y1} C ${x1 + delta} ${y1}, ${x2 - delta} ${y2}, ${x2} ${y2}`;
}
