import { useMemo, useState } from 'react';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import { Link } from 'react-router-dom';
import { FiltroEstado, FiltroBusqueda, ProgresoStatsBar, CarrerasResumenList } from '../components/progreso';
import { ProgresoTree } from '../components/progreso/ProgresoTree';
import { MateriaDetailModal } from '../components/carrera/MateriaDetailModal';
import { EditarProgresoModal } from '../components/progreso/EditarProgresoModal';
import { MapaCorrelativas } from '../components/correlativas/MapaCorrelativas';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Button } from '../components/ui/Button';
import { useProgreso } from '../hooks/useProgreso';
import { usePlanEstudios } from '../hooks/usePlanEstudios';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useCarreraActiva } from '../hooks/useCarreras';
import { useCarrerasResumen } from '../hooks/useCarrerasResumen';
import { useCarreraStore } from '../store/carrera.store';
import { useAuthStore } from '../store/auth.store';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '../components/ui/Icon';
import type { ActualizarProgresoDto, Progreso } from '../types/progreso.types';
import type { MateriaPlanEstudios } from '../types/carrera.types';

export function ProgresoPage() {
    const setUsuarioCarreraId = useCarreraStore((s) => s.setUsuarioCarreraId);
    const { usuarioCarreraId, isLoading: cargandoCarrera, carreraActiva } = useCarreraActiva();
    const { data: resumenCarreras } = useCarrerasResumen();
    const authUsuario = useAuthStore((s) => s.usuario);
    const usuarioId = authUsuario?.id ?? authUsuario?.usuarioId;
    const queryClient = useQueryClient();

    const [vista, setVista] = useLocalStorage<'lista' | 'correlativas'>(
        'progreso-vista',
        'lista',
    );
    const [materiaDetalle, setMateriaDetalle] = useState<MateriaPlanEstudios | null>(null);
    const [progresoEditar, setProgresoEditar] = useState<Progreso | null>(null);
    const [expandirSignal, setExpandirSignal] = useState(0);
    const [contraerSignal, setContraerSignal] = useState(0);

    const {
        progresos,
        progresosTodos,
        totales,
        filtroEstado,
        setFiltroEstado,
        busqueda,
        setBusqueda,
        actualizar,
        isLoading,
        isSaving,
        error,
    } = useProgreso(usuarioCarreraId, carreraActiva?.carrera?.carreraId);

    const {
        data: planEstudios,
        isLoading: cargandoPlan,
        error: errorPlan,
        refetch: refetchPlan,
    } = usePlanEstudios(
        carreraActiva?.carrera?.carreraId,
        usuarioId,
        vista === 'correlativas',
    );

    const progresoPorMateria = useMemo(
        () =>
            new Map<number, Progreso>(
                progresosTodos.map((p: Progreso) => [p.materia.materiaId, p] as const),
            ),
        [progresosTodos],
    );

    if (cargandoCarrera || (usuarioCarreraId && isLoading)) {
        return <ProgresoSkeleton />;
    }

    if (error) {
        return (
            <QueryError
                error={error}
                onRetry={() => queryClient.invalidateQueries({ queryKey: ['progreso', usuarioCarreraId] })}
            />
        );
    }

    if (!usuarioCarreraId) {
        return <EmptyState
                iconName="books"
            title="No tenés carreras registradas"
            description="Inscribite a una carrera para registrar tu progreso académico."
            action={<Link to="/carreras" className="btn-primary">Ver carreras</Link>}
        />;
    }

    const carreraInactiva = carreraActiva && !carreraActiva.activo;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-text-default">Progreso Académico</h1>
                <p className="text-sm text-text-muted mt-1">
                    Gestioná las materias que estás cursando, en progreso o completadas, y actualizá sus estados y notas.
                </p>
            </div>

            {resumenCarreras && resumenCarreras.length > 0 && (
                <CarrerasResumenList
                    carreras={resumenCarreras}
                    usuarioCarreraIdActivo={usuarioCarreraId}
                    onSeleccionar={setUsuarioCarreraId}
                />
            )}

            <Card>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <h2 className="text-sm font-semibold text-text-default">Distribución de Estados</h2>
                    <ProgresoStatsBar totales={totales} />
                </div>
            </Card>

            <div className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {vista === 'lista' ? (
                        <div className="w-full sm:max-w-xs">
                            <FiltroBusqueda busqueda={busqueda} setBusqueda={setBusqueda} />
                        </div>
                    ) : (
                        <div className="hidden sm:block" />
                    )}
                    <SegmentedControl
                        ariaLabel="Vista del progreso"
                        value={vista}
                        onChange={setVista}
                        options={[
                            { value: 'lista', label: 'Vista lista' },
                            { value: 'correlativas', label: 'Vista correlativas' },
                        ]}
                        className="self-start sm:self-auto"
                    />
                </div>

                {vista === 'lista' && (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <FiltroEstado filtroEstado={filtroEstado} setFiltroEstado={setFiltroEstado} />
                        <div className="flex items-center gap-2">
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
                    </div>
                )}
            </div>

            {carreraInactiva && (
                <Card className="border-status-danger/30 bg-status-danger/5">
                    <div className="flex items-center gap-3 p-4">
                        <div className="w-10 h-10 rounded-md bg-status-danger/20 flex items-center justify-center flex-shrink-0">
                            <Icon name="warning" className="w-5 h-5 text-status-danger" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-status-danger">Carrera inactiva</h3>
                            <p className="text-text-subtle mt-1">
                                No se pueden realizar modificaciones en el progreso de carreras inactivas.
                                Reactivá la carrera desde la sección de Carreras para volver a editar tu progreso.
                            </p>
                        </div>
                    </div>
                </Card>
            )}

            {vista === 'lista' ? (
                <ProgresoTree
                    progresos={progresos}
                    onSave={actualizar}
                    isSaving={isSaving}
                    carreraId={carreraActiva?.carrera?.carreraId}
                    progresoMap={Object.fromEntries(
                        (progresosTodos as Progreso[]).map((p) => [
                            p.materia.materiaId,
                            { estado: p.estado.nombre, nota: p.nota, tipoAprobacion: p.tipoAprobacion },
                        ]),
                    )}
                    expandirSignal={expandirSignal}
                    contraerSignal={contraerSignal}
                    readOnly={!!carreraInactiva}
                    hayFiltros={busqueda.trim().length > 0 || filtroEstado !== 'todas'}
                    onLimpiarFiltros={() => {
                        setBusqueda('');
                        setFiltroEstado('todas');
                    }}
                />
            ) : (
                <Card className="overflow-hidden">
                    {cargandoPlan ? (
                        <div className="space-y-3 p-6">
                            <Skeleton className="h-8 w-48" />
                            <Skeleton className="h-64 w-full" />
                        </div>
                    ) : errorPlan ? (
                        <QueryError error={errorPlan} onRetry={() => refetchPlan()} />
                    ) : (
                        <MapaCorrelativas
                            materias={planEstudios?.materias ?? []}
                            mostrarNota
                            onMateriaClick={(materia) => setMateriaDetalle(materia)}
                            onEditarProgreso={
                                carreraInactiva
                                    ? undefined
                                    : (nodo) => {
                                          const progreso = progresoPorMateria.get(nodo.materiaId);
                                          if (progreso) setProgresoEditar(progreso);
                                      }
                            }
                        />
                    )}
                </Card>
            )}

            <MateriaDetailModal
                isOpen={!!materiaDetalle}
                onClose={() => setMateriaDetalle(null)}
                materia={materiaDetalle}
            />

            {progresoEditar && (
                <EditarProgresoModal
                    key={progresoEditar.progresoId}
                    isOpen
                    onClose={() => setProgresoEditar(null)}
                    materiaNombre={progresoEditar.materia.nombre}
                    estadoActual={progresoEditar.estado.nombre}
                    notaActual={progresoEditar.nota}
                    tipoActual={progresoEditar.tipoAprobacion}
                    onSave={(data) => {
                        const carreraId = carreraActiva?.carrera?.carreraId;
                        if (!carreraId) return;
                        actualizar(progresoEditar.progresoId, {
                            estado: data.estado as ActualizarProgresoDto['estado'],
                            nota: data.nota,
                            tipoAprobacion:
                                data.tipoAprobacion as ActualizarProgresoDto['tipoAprobacion'],
                            carreraId,
                        });
                    }}
                    isSaving={isSaving}
                />
            )}
        </div>
    );
}

export default ProgresoPage;

function ProgresoSkeleton() {
    return (
        <div className="space-y-6">
            <Skeleton className="h-8 w-64" />
            <Card>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <Skeleton className="h-6 w-48" />
                    <div className="flex gap-2">
                        <Skeleton className="h-6 w-24" />
                        <Skeleton className="h-6 w-24" />
                        <Skeleton className="h-6 w-24" />
                    </div>
                </div>
            </Card>
            <div className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Skeleton className="h-10 w-full sm:w-72" />
                    <Skeleton className="h-8 w-64" />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Skeleton className="h-8 w-80 max-w-full" />
                    <div className="flex gap-2">
                        <Skeleton className="h-8 w-28" />
                        <Skeleton className="h-8 w-28" />
                    </div>
                </div>
            </div>
            <div className="space-y-4">
                {[...Array(10)].map((_, i) => (
                    <Card key={i}>
                        <div className="flex items-center space-x-4">
                            <Skeleton className="h-6 w-6 rounded-full" />
                            <Skeleton className="h-6 w-48" />
                            <Skeleton className="h-6 w-20" />
                            <Skeleton className="h-6 w-16" />
                            <Skeleton className="h-6 w-20" />
                            <Skeleton className="h-6 w-20" />
                            <Skeleton className="h-8 w-16" />
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
}