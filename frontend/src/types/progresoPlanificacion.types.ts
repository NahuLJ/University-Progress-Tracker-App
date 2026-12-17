export type InstanciaPlanificacion =
    | 'Verano'
    | '1er Cuatrimestre'
    | '2do Cuatrimestre';

export type EstadoProgresoPlanificacion =
    | 'Completada'
    | 'CompletadaEnPeriodo'
    | 'En Proceso'
    | 'Pendiente';

export interface PeriodoCompletadoSimulado {
    periodoId: number;
    anio: number;
    instancia: InstanciaPlanificacion;
    etiqueta: string;
}

export interface PeriodoResumenSimulacion {
    periodoId: number;
    anio: number;
    instancia: InstanciaPlanificacion;
    nombre: string;
    etiqueta: string;
}

export interface CorrelativaProgresoPlanificacion {
    correlativaId: number;
    materiaId: number;
    materiaCorrelativaId: number;
    materiaCorrelativa: {
        materiaId: number;
        nombre: string;
        codigo: string;
    };
    estado: EstadoProgresoPlanificacion;
    periodoCompletado: PeriodoCompletadoSimulado | null;
}

export interface EsCorrelativaDeProgresoPlanificacion {
    materiaId: number;
    nombre: string;
    codigo: string;
    creditos: number;
    estado: EstadoProgresoPlanificacion;
    periodoCompletado: PeriodoCompletadoSimulado | null;
}

export interface MateriaProgresoPlanificacion {
    materiaId: number;
    carreraMateriaId: number;
    nombre: string;
    codigo: string;
    descripcion: string | null;
    cargaHoraria: number;
    creditos: number;
    anio: number;
    cuatrimestre: number;
    orden: number;
    estado: EstadoProgresoPlanificacion;
    periodoCompletado: PeriodoCompletadoSimulado | null;
    correlativas: CorrelativaProgresoPlanificacion[];
    esCorrelativaDe: EsCorrelativaDeProgresoPlanificacion[];
}

export interface ProgresoPlanificacionResponse {
    planificacion: PeriodoResumenSimulacion & {
        trayectoria: { trayectoriaId: number; nombre: string };
    };
    camino: (PeriodoResumenSimulacion & { esActual: boolean })[];
    carrera: {
        carreraId: number;
        nombre: string;
        descripcion: string | null;
        duracionAnios?: number;
    };
    resumen: {
        totalMaterias: number;
        completadas: number;
        completadasEnPeriodo: number;
        enProceso: number;
        pendientes: number;
    };
    materias: MateriaProgresoPlanificacion[];
    anios: {
        anio: number;
        cuatrimestres: {
            cuatrimestre: number;
            materias: MateriaProgresoPlanificacion[];
        }[];
    }[];
}
