import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { PageHeader } from '../components/layout/PageHeader';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';
import { ViewTransition } from '../components/motion/ViewTransition';
import { FilterReveal } from '../components/motion/FilterReveal';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import { FiltroBusqueda, ResumenProgreso } from '../components/progreso';
import type { FiltroBusquedaHandle } from '../components/progreso';
import { ProgresoTree } from '../components/progreso/ProgresoTree';
import { ProgresoTable } from '../components/progreso/ProgresoTable';
import { MateriaDetailModal } from '../components/carrera/MateriaDetailModal';
import { EditarProgresoModal } from '../components/progreso/EditarProgresoModal';
import { MapaCorrelativas } from '../components/correlativas/MapaCorrelativas';
import { useProgreso } from '../hooks/useProgreso';
import { usePlanEstudios } from '../hooks/usePlanEstudios';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useLayoutBleed } from '../layouts/LayoutBleedContext';
import { useCarreraActiva } from '../hooks/useCarreras';
import { useAuthStore } from '../store/auth.store';
import type { ActualizarProgresoDto, Progreso } from '../types/progreso.types';
import type { MateriaPlanEstudios } from '../types/carrera.types';

const TITULO = 'Progreso académico';
const DESCRIPCION =
    'Gestioná las materias que estás cursando, en progreso o completadas, y actualizá sus estados y notas.';

type VistaProgreso = 'lista' | 'tabla' | 'correlativas';

function esVistaProgreso(valor: string | null): valor is VistaProgreso {
    return valor === 'lista' || valor === 'tabla' || valor === 'correlativas';
}

export function ProgresoPage() {
    const { usuarioCarreraId, isLoading: cargandoCarrera, carreraActiva } = useCarreraActiva();
    const authUsuario = useAuthStore((s) => s.usuario);
    const usuarioId = authUsuario?.id ?? authUsuario?.usuarioId;
    const queryClient = useQueryClient();
    const [searchParams, setSearchParams] = useSearchParams();
    const filtroBusquedaRef = useRef<FiltroBusquedaHandle>(null);

    const [vistaGuardada, setVistaGuardada] = useLocalStorage<VistaProgreso>(
        'progreso-vista',
        'lista',
    );
    const vistaParam = searchParams.get('vista');
    const vistaSeleccionada: VistaProgreso = esVistaProgreso(vistaParam)
        ? vistaParam
        : vistaGuardada;
    const vista: VistaProgreso = vistaSeleccionada;
    useLayoutBleed(vista === 'correlativas');
    const opcionesVista = [
        { value: 'lista' as const, label: 'Árbol' },
        { value: 'tabla' as const, label: 'Tabla' },
        { value: 'correlativas' as const, label: 'Correlativas' },
    ];
    const setVista = (nueva: VistaProgreso) => {
        setVistaGuardada(nueva);
        const next = new URLSearchParams(searchParams);
        if (nueva === 'lista') next.delete('vista');
        else next.set('vista', nueva);
        setSearchParams(next, { replace: true });
    };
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
                (progresosTodos as Progreso[]).map((p) => [p.materia.materiaId, p] as const),
            ),
        [progresosTodos],
    );

    if (cargandoCarrera || (usuarioCarreraId && isLoading)) {
        return <ProgresoSkeleton />;
    }

    if (error) {
        return (
            <PageReveal className="space-y-6">
                <PageHeader title={TITULO} description={DESCRIPCION} />
                <QueryError
                    error={error}
                    onRetry={() =>
                        queryClient.invalidateQueries({ queryKey: ['progreso', usuarioCarreraId] })
                    }
                />
            </PageReveal>
        );
    }

    if (!usuarioCarreraId) {
        return (
            <PageReveal className="space-y-6">
                <PageHeader title={TITULO} description={DESCRIPCION} />
                <EmptyState
                    iconName="books"
                    title="No tenés carreras registradas"
                    description="Inscribite a una carrera para registrar tu progreso académico."
                    action={
                        <ButtonLink to="/carreras" size="sm">
                            Ver carreras
                        </ButtonLink>
                    }
                />
            </PageReveal>
        );
    }

    const carreraInactiva = Boolean(carreraActiva && !carreraActiva.activo);
    const totalFiltrado = progresos.length;
    const totalGeneral = progresosTodos.length;

    const limpiarFiltros = () => {
        filtroBusquedaRef.current?.cancel();
        setBusqueda('');
        setFiltroEstado('todas');
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete('q');
            next.delete('estado');
            return next;
        });
        filtroBusquedaRef.current?.focus();
    };

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title={TITULO}
                description={DESCRIPCION}
                meta={
                    <>
                        {carreraActiva?.carrera?.nombre && (
                            <span className="text-sm text-text-subtle">
                                {carreraActiva.carrera.nombre}
                            </span>
                        )}
                        {carreraInactiva && (
                            <span className="badge badge-warning">Solo lectura</span>
                        )}
                    </>
                }
            />

            {carreraInactiva && (
                <Alert variant="warning">
                    <strong className="font-semibold">Carrera inactiva.</strong> No se pueden
                    realizar modificaciones en el progreso de una carrera inactiva. Reactivala
                    desde{' '}
                    <Link
                        to="/carreras"
                        className="font-medium underline underline-offset-2 hover:no-underline"
                    >
                        Carreras
                    </Link>{' '}
                    para volver a editar tu progreso.
                </Alert>
            )}

            <RevealSection>
                <ResumenProgreso
                    totales={totales}
                    filtroEstado={filtroEstado}
                    setFiltroEstado={setFiltroEstado}
                    mostrarFiltro={vista !== 'correlativas'}
                />
            </RevealSection>

            <RevealSection className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <div className="min-w-0 sm:max-w-xs sm:flex-1">
                        {vista !== 'correlativas' && (
                            <FiltroBusqueda
                                ref={filtroBusquedaRef}
                                busqueda={busqueda}
                                setBusqueda={setBusqueda}
                            />
                        )}
                    </div>
                    <SegmentedControl
                        ariaLabel="Vista del progreso"
                        value={vista}
                        onChange={setVista}
                        options={opcionesVista}
                        className="self-start sm:self-auto"
                    />
                </div>

                {vista !== 'correlativas' && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-text-muted" aria-live="polite">
                            {totalFiltrado === totalGeneral
                                ? `${totalGeneral} ${totalGeneral === 1 ? 'materia' : 'materias'}`
                                : `${totalFiltrado} de ${totalGeneral} materias`}
                        </p>
                        {vista === 'lista' && (
                            <div className="flex flex-wrap items-center gap-2">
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
                )}
            </RevealSection>

            <RevealSection>
                <ViewTransition
                    viewKey={vista}
                    order={['lista', 'tabla', 'correlativas']}
                    className="min-w-0"
                >
                {vista === 'lista' || vista === 'tabla' ? (
                <FilterReveal triggerKey={`${vista}|${busqueda.trim().toLowerCase()}|${filtroEstado}`}>
                {vista === 'lista' ? (
                <ProgresoTree
                    progresos={progresos}
                    onSave={actualizar}
                    isSaving={isSaving}
                    carreraId={carreraActiva?.carrera?.carreraId}
                    progresoMap={Object.fromEntries(
                        (progresosTodos as Progreso[]).map((p) => [
                            p.materia.materiaId,
                            {
                                estado: p.estado.nombre,
                                nota: p.nota,
                                tipoAprobacion: p.tipoAprobacion,
                            },
                        ]),
                    )}
                    expandirSignal={expandirSignal}
                    contraerSignal={contraerSignal}
                    readOnly={carreraInactiva}
                    hayFiltros={busqueda.trim().length > 0 || filtroEstado !== 'todas'}
                    onLimpiarFiltros={limpiarFiltros}
                />
            ) : (
                <ProgresoTable
                    progresos={progresos}
                    onSave={actualizar}
                    isSaving={isSaving}
                    carreraId={carreraActiva?.carrera?.carreraId}
                    progresoMap={Object.fromEntries(
                        (progresosTodos as Progreso[]).map((p) => [
                            p.materia.materiaId,
                            {
                                estado: p.estado.nombre,
                                nota: p.nota,
                                tipoAprobacion: p.tipoAprobacion,
                            },
                        ]),
                    )}
                    readOnly={carreraInactiva}
                    hayFiltros={busqueda.trim().length > 0 || filtroEstado !== 'todas'}
                    onLimpiarFiltros={limpiarFiltros}
                />
            )}
                </FilterReveal>
            ) : (
                <Card padding="none" className="min-w-0 max-w-full overflow-hidden">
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
                </ViewTransition>
            </RevealSection>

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
        </PageReveal>
    );
}

export default ProgresoPage;

function ProgresoSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="space-y-2">
                <Skeleton className="h-9 w-64 max-w-full" />
                <Skeleton className="h-4 w-full max-w-lg" />
                <Skeleton className="h-4 w-40" />
            </div>

            <div className="rounded-card border border-hairline bg-bg-surface p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="w-full space-y-2 lg:max-w-md">
                        <Skeleton className="h-4 w-36" />
                        <Skeleton className="h-1.5 w-full" />
                    </div>
                    <Skeleton className="h-11 w-full max-w-md sm:w-80" />
                </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Skeleton className="h-11 w-full sm:h-10 sm:w-64" />
                <Skeleton className="h-11 w-56 sm:h-9" />
            </div>

            <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                    <div
                        key={i}
                        className="rounded-card border border-hairline bg-bg-surface p-4"
                    >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <Skeleton className="h-5 w-40" />
                            <Skeleton className="h-4 w-28" />
                        </div>
                        <div className="mt-4 space-y-2">
                            {[...Array(3)].map((_, j) => (
                                <Skeleton key={j} className="h-14 w-full" />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
