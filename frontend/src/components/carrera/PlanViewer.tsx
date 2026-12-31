import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { SegmentedControl } from '../ui/SegmentedControl';
import { EmptyState } from '../common/EmptyState';
import { PlanEstudiosTree } from './PlanEstudiosTree';
import { PlanEstudiosTabla } from './PlanEstudiosTabla';
import { MateriaDetailModal } from './MateriaDetailModal';
import { MapaCorrelativas } from '../correlativas/MapaCorrelativas';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useLayoutBleed } from '../../layouts/LayoutBleedContext';
import { ViewTransition } from '../motion/ViewTransition';
import type { MateriaPlanEstudios, PlanEstudios } from '../../types/carrera.types';

export type VistaPlan = 'arbol' | 'tabla' | 'correlativas';

const VISTAS_VALIDAS: VistaPlan[] = ['arbol', 'tabla', 'correlativas'];

function esVistaPlan(valor: string | null): valor is VistaPlan {
    return valor === 'arbol' || valor === 'tabla' || valor === 'correlativas';
}

interface PlanViewerProps {
    planEstudios: PlanEstudios;
    /** Clave de localStorage donde se recuerda la vista elegida. */
    storageKey: string;
    /** Vista inicial cuando no hay preferencia guardada ni parámetro en la URL. */
    vistaPorDefecto?: VistaPlan;
    /** Título de la cabecera del panel. */
    titulo?: string;
    mostrarNota?: boolean;
    mostrarTipoAprobacion?: boolean;
    /** Oculta el panel cuando no hay materias para explorar. */
    mostrarSelector?: boolean;
    className?: string;
}

export function PlanViewer({
    planEstudios,
    storageKey,
    vistaPorDefecto = 'arbol',
    titulo = 'Plan de estudios',
    mostrarNota = true,
    mostrarTipoAprobacion = true,
    mostrarSelector = true,
    className,
}: PlanViewerProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const [vistaGuardada, setVistaGuardada] = useLocalStorage<VistaPlan>(storageKey, vistaPorDefecto);
    const vistaParam = searchParams.get('vista');
    const vistaSeleccionada: VistaPlan = esVistaPlan(vistaParam)
        ? vistaParam
        : VISTAS_VALIDAS.includes(vistaGuardada)
            ? vistaGuardada
            : vistaPorDefecto;
    const vistaActiva = vistaSeleccionada;
    const opcionesVista = [
        { value: 'arbol' as const, label: 'Vista árbol' },
        { value: 'tabla' as const, label: 'Vista tabla' },
        { value: 'correlativas' as const, label: 'Vista correlativas' },
    ];

    const [materiaSeleccionada, setMateriaSeleccionada] =
        useState<MateriaPlanEstudios | null>(null);
    const [expandirSignal, setExpandirSignal] = useState(0);
    const [contraerSignal, setContraerSignal] = useState(0);

    const cambiarVista = (nueva: VistaPlan) => {
        setVistaGuardada(nueva);
        const next = new URLSearchParams(searchParams);
        if (nueva === vistaPorDefecto) next.delete('vista');
        else next.set('vista', nueva);
        setSearchParams(next, { replace: true });
    };

    const totalMaterias = planEstudios.anios.reduce(
        (total, anio) =>
            total +
            anio.cuatrimestres.reduce(
                (subtotal, cuatrimestre) => subtotal + cuatrimestre.materias.length,
                0,
            ),
        0,
    );
    const hayMaterias = planEstudios.anios.length > 0;
    const mostrarVistas = hayMaterias && planEstudios.materias.length > 0;
    const mostrarMapa = mostrarVistas && vistaActiva === 'correlativas';

    useLayoutBleed(mostrarMapa);

    return (
        <div className={className ? `space-y-3 ${className}` : 'space-y-3'}>
            <Card padding="none" className="relative overflow-hidden">
                <div className="border-b border-hairline px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-wrap items-center gap-3">
                            <h3 className="text-sm font-semibold text-text-default">{titulo}</h3>
                            <span className="badge badge-info">
                                {totalMaterias} {totalMaterias === 1 ? 'materia' : 'materias'}
                            </span>
                        </div>
                        {mostrarSelector && mostrarVistas && (
                            <SegmentedControl
                                ariaLabel="Vista del plan de estudios"
                                value={vistaActiva}
                                onChange={cambiarVista}
                                options={opcionesVista}
                            />
                        )}
                    </div>
                    {mostrarVistas && vistaActiva === 'arbol' && hayMaterias && (
                        <div className="mt-3 flex flex-wrap justify-end gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setExpandirSignal((prev) => prev + 1)}
                            >
                                Expandir todo
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setContraerSignal((prev) => prev + 1)}
                            >
                                Contraer todo
                            </Button>
                        </div>
                    )}
                </div>

                {!hayMaterias ? (
                    <EmptyState
                        iconName="books"
                        title="Sin plan de estudios cargado"
                        description="Esta carrera todavía no tiene materias cargadas. Contactá a un administrador para configurar el plan de estudios."
                    />
                ) : (
                    <ViewTransition viewKey={vistaActiva} order={['arbol', 'tabla', 'correlativas']} className="min-w-0">
                        {vistaActiva === 'arbol' ? (
                            <PlanEstudiosTree
                                planEstudios={planEstudios}
                                onMateriaClick={(materia) => setMateriaSeleccionada(materia)}
                                expandirSignal={expandirSignal}
                                contraerSignal={contraerSignal}
                            />
                        ) : vistaActiva === 'tabla' ? (
                            <PlanEstudiosTabla
                                planEstudios={planEstudios}
                                onMateriaClick={(materia) => setMateriaSeleccionada(materia)}
                            />
                        ) : (
                            <MapaCorrelativas
                                materias={planEstudios.materias}
                                onMateriaClick={(materia) => setMateriaSeleccionada(materia)}
                            />
                        )}
                    </ViewTransition>
                )}
            </Card>

            <MateriaDetailModal
                isOpen={!!materiaSeleccionada}
                onClose={() => setMateriaSeleccionada(null)}
                materia={materiaSeleccionada}
                mostrarNota={mostrarNota}
                mostrarTipoAprobacion={mostrarTipoAprobacion}
            />
        </div>
    );
}
