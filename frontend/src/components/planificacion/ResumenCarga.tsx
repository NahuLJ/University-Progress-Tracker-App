import { useMemo } from 'react';
import { ProgressBar } from '../ui/ProgressBar';
import { usePlanificacionStore } from '../../store/planificacion.store';
import { HORAS_POR_BLOQUE } from '../../types/planificacion.types';
import type { MateriaEnCelda } from '../../types/planificacion.types';

interface CargaMateria {
    materia: MateriaEnCelda;
    asignadas: number;
}

export function ResumenCarga({ className }: { className?: string }) {
    const celdas = usePlanificacionStore((s) => s.celdas);

    const { asignadas, planificadas, materias } = useMemo(() => {
        const porMateria = new Map<number, CargaMateria>();
        let bloques = 0;

        for (const materia of Object.values(celdas)) {
            if (!materia) continue;
            bloques += 1;
            const actual = porMateria.get(materia.materiaId);
            if (actual) {
                actual.asignadas += HORAS_POR_BLOQUE;
            } else {
                porMateria.set(materia.materiaId, {
                    materia,
                    asignadas: HORAS_POR_BLOQUE,
                });
            }
        }

        const lista = [...porMateria.values()].sort((a, b) =>
            a.materia.nombre.localeCompare(b.materia.nombre, 'es'),
        );

        return {
            asignadas: bloques * HORAS_POR_BLOQUE,
            planificadas: lista.reduce((total, item) => total + item.materia.cargaHoraria, 0),
            materias: lista,
        };
    }, [celdas]);

    return (
        <div className={className}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="label">Carga semanal</h3>
                <p className="font-mono text-xs tabular-nums text-text-muted">
                    {asignadas} h asignadas de {planificadas} h planificadas
                </p>
            </div>

            {planificadas > 0 ? (
                <>
                    <ProgressBar
                        value={asignadas}
                        max={planificadas}
                        color={asignadas >= planificadas ? 'success' : 'primary'}
                        className="mt-2"
                        ariaLabel="Horas semanales asignadas sobre horas planificadas"
                    />
                    <ul className="mt-3 space-y-1.5">
                        {materias.map(({ materia, asignadas: asignadasMateria }) => {
                            const faltan = Math.max(materia.cargaHoraria - asignadasMateria, 0);
                            return (
                                <li
                                    key={materia.materiaId}
                                    className="flex items-start gap-x-3 gap-y-0.5 text-xs"
                                >
                                    <span className="min-w-0 flex-1 break-words text-text-subtle">
                                        <span className="codigo-chip mr-1.5 px-1.5 py-0 text-[10px]">
                                            {materia.codigo}
                                        </span>
                                        {materia.nombre}
                                    </span>
                                    <span className="ml-auto shrink-0 whitespace-nowrap text-right font-mono tabular-nums text-text-muted">
                                        {asignadasMateria}/{materia.cargaHoraria} h
                                    </span>
                                    {faltan > 0 && (
                                        <span className="w-full text-xs text-status-warning">
                                            {faltan === 1
                                                ? 'Falta 1 h por asignar.'
                                                : `Faltan ${faltan} h por asignar.`}
                                        </span>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </>
            ) : (
                <p className="mt-2 text-xs text-text-muted">
                    Asigná materias al calendario para ver el resumen de horas.
                </p>
            )}
        </div>
    );
}
