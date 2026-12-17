import type { MateriaPlanEstudios } from './carrera.types';
import type { PeriodoCompletadoSimulado } from './progresoPlanificacion.types';

export type EstadoMapa =
    | 'Completada'
    | 'CompletadaEnPeriodo'
    | 'En Proceso'
    | 'Pendiente';

export interface NodoMapa {
    materiaId: number;
    nombre: string;
    codigo: string;
    creditos: number;
    anio: number;
    cuatrimestre: number;
    orden: number;
    estado: EstadoMapa;
    periodoCompletado?: PeriodoCompletadoSimulado | null;
    nota: number | null;
    tipoAprobacion: string | null;
}

export interface AristaMapa {
    id: string;
    desde: number;
    hasta: number;
}

export interface ColumnaMapa {
    key: string;
    anio: number;
    cuatrimestre: number;
    nodos: NodoMapa[];
}

export interface GrafoMapa {
    nodos: NodoMapa[];
    aristas: AristaMapa[];
    columnas: ColumnaMapa[];
    faltantes: number;
}

export interface NodoPosicionado extends NodoMapa {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface ColumnaPosicionada {
    key: string;
    anio: number;
    cuatrimestre: number;
    x: number;
    width: number;
}

export interface LayoutMapa {
    nodos: NodoPosicionado[];
    columnas: ColumnaPosicionada[];
    ancho: number;
    alto: number;
    carriles: Map<string, Map<number, number>>;
}

export type MateriaMapa = MateriaPlanEstudios;
