import type { PeriodoCompletadoSimulado } from '../types/progresoPlanificacion.types';

interface MateriaConEstado {
    estadoUsuario?: string | null;
    estadoSimulado?: string | null;
}

export function resolverEstadoMateria(materia: MateriaConEstado): string {
    return materia.estadoSimulado ?? materia.estadoUsuario ?? 'Pendiente';
}

export function etiquetaEstadoMateria(
    estado: string | null | undefined,
    periodoCompletado?: PeriodoCompletadoSimulado | null,
): string {
    if (estado === 'CompletadaEnPeriodo') {
        return periodoCompletado?.etiqueta
            ? `Completada en ${periodoCompletado.etiqueta}`
            : 'Completada en período';
    }
    return estado ?? 'Pendiente';
}
