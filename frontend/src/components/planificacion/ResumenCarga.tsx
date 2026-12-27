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
                                    className="grid grid-cols-[minmax(0,1fr)_5.5rem] grid-rows-[auto_auto_auto] items-start gap-x-2 border-b border-hairline pb-2 text-xs last:border-b-0 last:pb-0"
                                >
                                    <div className="px-0.5 py-0.5">
                                        <span className="codigo-chip px-1.5 py-0 text-xs">
                                            {materia.codigo}
                                        </span>
                                    </div>
                                    <div className="px-1 py-0.5 text-right font-mono tabular-nums text-text-muted">
                                        {asignadasMateria}/{materia.cargaHoraria} h
                                    </div>
                                    <div className="col-span-2 min-w-0 px-0.5 break-words text-text-subtle">
                                        {materia.nombre}
                                    </div>
                                    {asignadasMateria > 0 && faltan > 0 && (
                                        <div
                                            className="col-span-2 px-0.5 text-left text-xs text-status-warning"
                                            aria-label={`${faltan} horas faltantes por asignar`}
                                        >
                                            {faltan === 1
                                                ? 'Falta 1 h por asignar.'
                                                : `Faltan ${faltan} h por asignar.`}
                                        </div>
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
