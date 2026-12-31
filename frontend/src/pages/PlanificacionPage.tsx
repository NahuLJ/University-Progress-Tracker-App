import { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams, Link, useNavigate, useBlocker } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { Skeleton } from '../components/ui/Skeleton';
import { Modal } from '../components/ui/Modal';
import { Icon } from '../components/ui/Icon';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { PageHeader } from '../components/layout/PageHeader';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';
import { CalendarioSemanal } from '../components/planificacion/CalendarioSemanal';
import { ConfirmarEliminacionModal } from '../components/planificacion/ConfirmarEliminacionModal';
import { usePlanificacion } from '../hooks/usePlanificacion';
import { usePlanificacionStore } from '../store/planificacion.store';
import { useCarreraActiva } from '../hooks/useCarreras';
import { useProgreso } from '../hooks/useProgreso';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import { MateriasDesbloqueablesList } from '../components/planificacion/Extras';
import { planificacionService } from '../services/planificacion.service';
import { useNotificationStore } from '../store/notification.store';
import { useSidebarStore } from '../store/sidebar.store';
import { EditarPeriodoModal } from '../components/planificacion/EditarPeriodoModal';
import { NuevoPeriodoModal } from '../components/planificacion/NuevoPeriodoModal';
import { ExcepcionCorrelativasModal } from '../components/planificacion/ExcepcionCorrelativasModal';
import { cn } from '../utils/cn';
import type { DropdownMenuItem } from '../components/ui/DropdownMenu';
import type { MateriaEnCelda, MateriaImpactada } from '../types/planificacion.types';

export function PlanificacionPage() {
    const { id } = useParams<{ id: string }>();
    const periodoId = id ? parseInt(id, 10) : null;
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const addNotification = useNotificationStore((s) => s.addNotification);
    const collapsed = useSidebarStore((s) => s.collapsed);

    const { usuarioCarreraId, carreraActiva, isLoading: cargandoCarrera } = useCarreraActiva();
    const carreraId = carreraActiva?.carreraId ?? null;

    const {
        periodos,
        periodosLoading,
        periodosError,
        guardar,
        cargarPeriodo,
        materiasDesbloqueables,
        excepcion,
        excepcionLoading,
        activarExcepcion,
        desactivarExcepcion,
        store,
    } = usePlanificacion(usuarioCarreraId, carreraId);
    const blocker = useBlocker(store.dirty);

    const [mostrarDescarte, setMostrarDescarte] = useState(false);
    const [mostrarEditar, setMostrarEditar] = useState(false);
    const [mostrarDescartarCambios, setMostrarDescartarCambios] = useState(false);
    const [mostrarNuevoSucesivo, setMostrarNuevoSucesivo] = useState(false);
    const [mostrarExcepcion, setMostrarExcepcion] = useState(false);
    const [impactoState, setImpactoState] = useState<{
        materia: MateriaEnCelda;
        bloqueId: number;
        dia: string;
        impactadas: MateriaImpactada[];
    } | null>(null);

    const { progresos } = useProgreso(usuarioCarreraId);
    const idsCompletadas = useMemo(() => {
        if (!progresos) return new Set<number>();
        return new Set(
            progresos
                .filter((p) => p.estado.nombre === 'Completada')
                .map((p) => p.materia.materiaId),
        );
    }, [progresos]);

    const periodoActivo = store.periodoActivo;
    const periodoExiste = periodos?.some((p) => p.periodoId === periodoId);

    const periodoFull = useMemo(() => {
        if (!periodoId || !periodos) return null;
        return periodos.find((p) => p.periodoId === periodoId) ?? null;
    }, [periodoId, periodos]);

    const trayectoria = periodoFull?.trayectoria ?? null;
    const destinoVolver = trayectoria
        ? `/trayectoria/${trayectoria.trayectoriaId}`
        : '/planificaciones';
    const etiquetaVolver = trayectoria
        ? 'Volver a la trayectoria'
        : 'Volver a planificaciones';

    const periodoVista = periodoFull ?? periodoActivo;
    const etiquetaPeriodo = periodoVista
        ? `${periodoVista.anio} · ${periodoVista.instancia.toLowerCase()}${periodoVista.nombre ? ` · ${periodoVista.nombre}` : ''}`
        : 'Planificación';

    useEffect(() => {
        if (!periodosLoading && periodos && periodoId && !isNaN(periodoId) && periodoExiste) {
            cargarPeriodo(periodoId);
        }
    }, [periodosLoading, periodos, periodoId, cargarPeriodo, periodoExiste]);

    useEffect(() => {
        return () => {
            usePlanificacionStore.getState().limpiarStore();
        };
    }, []);

    useEffect(() => {
        if (!store.dirty) return;

        const confirmarSalida = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = '';
        };

        window.addEventListener('beforeunload', confirmarSalida);
        return () => window.removeEventListener('beforeunload', confirmarSalida);
    }, [store.dirty]);

    const handleEditar = () => {
        if (periodoActivo) {
            setMostrarEditar(true);
        }
    };

    const quitarMateriaConDeshacer = useCallback((materia: MateriaEnCelda, bloqueId: number, dia: string) => {
        const state = usePlanificacionStore.getState();
        const snapshot = {
            celdas: state.celdas,
            materiasDisponibles: state.materiasDisponibles,
            removidas: state.removidas,
            dirty: state.dirty,
        };
        state.quitarMateria(bloqueId, dia);
        const despues = usePlanificacionStore.getState();

        addNotification(`Se quitó ${materia.nombre}`, 'success', {
            duration: 7000,
            aboveStickyBar: true,
            action: {
                label: 'Deshacer',
                onClick: () => {
                    const actual = usePlanificacionStore.getState();
                    if (
                        actual.celdas !== despues.celdas ||
                        actual.materiasDisponibles !== despues.materiasDisponibles ||
                        actual.removidas !== despues.removidas
                    ) {
                        return;
                    }
                    usePlanificacionStore.setState(snapshot);
                },
            },
        });
    }, [addNotification]);

    const handleBeforeQuitar = useCallback(async (materia: MateriaEnCelda, bloqueId: number, dia: string) => {
        if (idsCompletadas.has(materia.materiaId)) {
            addNotification('No se puede eliminar una materia completada', 'error');
            return;
        }

        const celdas = usePlanificacionStore.getState().celdas;
        const bloquesMateria = Object.values(celdas).filter(m => m?.materiaId === materia.materiaId).length;

        if (bloquesMateria > 1) {
            quitarMateriaConDeshacer(materia, bloqueId, dia);
            return;
        }

        if (materia.planificacionId === 0) {
            quitarMateriaConDeshacer(materia, bloqueId, dia);
            return;
        }

        try {
            const impactadas = await planificacionService.obtenerImpactoEliminacion(materia.planificacionId);
            if (impactadas.length === 0) {
                quitarMateriaConDeshacer(materia, bloqueId, dia);
            } else {
                setImpactoState({ materia, bloqueId, dia, impactadas });
            }
        } catch {
            quitarMateriaConDeshacer(materia, bloqueId, dia);
        }
    }, [idsCompletadas, addNotification, quitarMateriaConDeshacer]);

    const handleImpactoCascade = useCallback(async () => {
        if (!impactoState || !periodoId) return;
        const { materia } = impactoState;
        try {
            await planificacionService.eliminarMateriaPlanificada(materia.planificacionId, 'cascade');

            const state = usePlanificacionStore.getState();
            const keysAEliminar = Object.entries(state.celdas)
                .filter(([, m]) => m?.materiaId === materia.materiaId)
                .map(([k]) => k);
            const newCeldas = { ...state.celdas };
            for (const k of keysAEliminar) {
                delete newCeldas[k];
            }
            const nuevasDisponibles = [...state.materiasDisponibles];
            if (!nuevasDisponibles.some(m => m.materiaId === materia.materiaId)) {
                nuevasDisponibles.push(materia);
            }
            usePlanificacionStore.setState({ celdas: newCeldas, materiasDisponibles: nuevasDisponibles });

            addNotification('Materia eliminada en cascada', 'success');
            queryClient.invalidateQueries({ queryKey: ['trayectoria'] });
            queryClient.invalidateQueries({ queryKey: ['trayectoria-arbol'] });
            queryClient.invalidateQueries({ queryKey: ['planificacion'] });
        } catch {
            addNotification('Error al eliminar en cascada', 'error');
        }
        setImpactoState(null);
    }, [impactoState, addNotification, queryClient, periodoId]);

    if (cargandoCarrera || periodosLoading) {
        return <PlanificacionSkeleton />;
    }

    if (periodosError) {
        return (
            <PageReveal className="space-y-6">
                <QueryError
                    error={periodosError}
                    onRetry={() => queryClient.invalidateQueries({ queryKey: ['planificacion'] })}
                />
            </PageReveal>
        );
    }

    if (!usuarioCarreraId) {
        return (
            <PageReveal className="space-y-6">
                <EmptyState
                    iconName="calendar"
                    title="No tenés carreras registradas"
                    description="Inscribite a una carrera para planificar tus horarios."
                    action={
                        <ButtonLink to="/carreras" size="sm">
                            Ver carreras
                        </ButtonLink>
                    }
                />
            </PageReveal>
        );
    }

    if (!periodoId || isNaN(periodoId) || (periodos && !periodoExiste)) {
        return (
            <PageReveal className="space-y-6">
                <EmptyState
                    iconName="calendar"
                    title="Planificación no encontrada"
                    description="La planificación que buscás no existe o fue eliminada."
                    action={
                        <ButtonLink to="/planificaciones" size="sm">
                            Volver a planificaciones
                        </ButtonLink>
                    }
                />
            </PageReveal>
        );
    }

    const itemsMenu: DropdownMenuItem[] = [
        { label: 'Editar período', icon: 'edit', onSelect: handleEditar },
    ];
    if (trayectoria) {
        itemsMenu.push({
            label: 'Continuar desde esta planificación',
            icon: 'plus',
            onSelect: () => setMostrarNuevoSucesivo(true),
        });
    }
    itemsMenu.push({
        label: excepcion?.activa
            ? 'Excepción de correlativas (activa)'
            : 'Excepción de correlativas',
        icon: 'warning',
        onSelect: () => setMostrarExcepcion(true),
    });
    itemsMenu.push({
        label: 'Eliminar período',
        icon: 'delete',
        variant: 'danger',
        onSelect: () => setMostrarDescarte(true),
    });

    return (
        <PageReveal className={cn('space-y-6 pb-8', store.dirty && 'pb-24')}>
            <PageHeader
                backTo={destinoVolver}
                backLabel={etiquetaVolver}
                breadcrumb={
                    trayectoria ? (
                        <Breadcrumb
                            items={[
                                { label: 'Planificación', to: '/planificaciones?modo=trayectorias' },
                                {
                                    label: trayectoria.nombre,
                                    to: `/trayectoria/${trayectoria.trayectoriaId}`,
                                },
                                { label: etiquetaPeriodo },
                            ]}
                        />
                    ) : undefined
                }
                title={etiquetaPeriodo}
                meta={
                    <>
                        {carreraActiva?.carrera?.nombre && (
                            <span className="text-sm text-text-subtle">
                                {carreraActiva.carrera.nombre}
                            </span>
                        )}
                        {trayectoria && (
                            <span className="text-sm text-text-muted">
                                Trayectoria:{' '}
                                <Link
                                    to={`/trayectoria/${trayectoria.trayectoriaId}`}
                                    className="rounded-sm text-accent-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                >
                                    {trayectoria.nombre}
                                </Link>
                            </span>
                        )}
                        {excepcion?.activa && (
                            <span className="badge badge-warning">
                                Excepción de correlativas activa
                            </span>
                        )}
                    </>
                }
                actions={
                    <>
                        {trayectoria && (
                            <ButtonLink
                                to={`/planificacion/${periodoId}/progreso`}
                                variant="outline"
                                size="sm"
                            >
                                Ver progreso del plan
                            </ButtonLink>
                        )}
                        <DropdownMenu
                            label="Acciones de la planificación"
                            triggerContent={
                                <>
                                    Acciones
                                    <Icon name="chevron" className="h-4 w-4" />
                                </>
                            }
                            items={itemsMenu}
                        />
                    </>
                }
            />

            <RevealSection>
                <CalendarioSemanal
                    onBeforeQuitar={handleBeforeQuitar}
                    idsCompletadas={idsCompletadas}
                />
            </RevealSection>

            {materiasDesbloqueables.length > 0 && (
                <RevealSection>
                    <MateriasDesbloqueablesList materias={materiasDesbloqueables} />
                </RevealSection>
            )}

            {store.dirty && (
                <div
                    role="region"
                    aria-label="Cambios sin guardar"
                    className={cn(
                        'fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-bg-surface/95 px-4 py-3 shadow-lg shadow-black/30 backdrop-blur',
                        collapsed ? 'md:left-20' : 'md:left-56',
                    )}
                    style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
                >
                    <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-status-warning" aria-live="polite">
                            Cambios sin guardar
                        </p>
                        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
                            <Button
                                variant="ghost"
                                onClick={() => setMostrarDescartarCambios(true)}
                            >
                                Descartar
                            </Button>
                            <Button
                                onClick={() => periodoId && guardar.mutate(periodoId)}
                                loading={guardar.isPending}
                            >
                                Guardar cambios
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <Modal
                isOpen={mostrarDescarte}
                onClose={() => setMostrarDescarte(false)}
                title="Eliminar período"
                size="sm"
            >
                <div className="mb-6 space-y-2 text-text-subtle">
                    <p>¿Eliminar esta planificación? Los cambios realizados se perderán.</p>
                    {trayectoria && (
                        <p className="text-status-danger">
                            También se eliminarán todas las planificaciones que continúan
                            después de esta en la cadena.
                        </p>
                    )}
                </div>
                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setMostrarDescarte(false)}>
                        Cancelar
                    </Button>
                    <Button
                        variant="danger"
                        onClick={() => {
                            if (!periodoId) return;
                            setMostrarDescarte(false);
                            planificacionService.eliminarPeriodo(periodoId).then(() => {
                                queryClient.invalidateQueries({ queryKey: ['trayectoria'] });
                                queryClient.invalidateQueries({ queryKey: ['trayectorias'] });
                                queryClient.invalidateQueries({ queryKey: ['trayectoria-arbol'] });
                                queryClient.invalidateQueries({ queryKey: ['planificacion'] });
                                addNotification('Período eliminado', 'success');
                                usePlanificacionStore.getState().limpiarStore();
                                navigate(destinoVolver, { replace: true });
                            });
                        }}
                    >
                        Eliminar período
                    </Button>
                </div>
            </Modal>

            <Modal
                isOpen={mostrarDescartarCambios}
                onClose={() => setMostrarDescartarCambios(false)}
                title="Descartar cambios"
                size="sm"
            >
                <p className="text-text-subtle mb-6">
                    ¿Descartar cambios sin guardar? Los cambios realizados se perderán.
                </p>
                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setMostrarDescartarCambios(false)}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={() => {
                            setMostrarDescartarCambios(false);
                            store.resetCeldas();
                            if (periodoId) cargarPeriodo(periodoId);
                        }}
                    >
                        Descartar
                    </Button>
                </div>
            </Modal>

            <EditarPeriodoModal
                isOpen={mostrarEditar}
                onClose={() => setMostrarEditar(false)}
                readonlyAnioInstancia={!!trayectoria}
                onSuccess={(data) => {
                    if (!periodoId) return;
                    planificacionService.actualizarPeriodo(periodoId, data).then(() => {
                        queryClient.invalidateQueries({ queryKey: ['planificacion'] });
                        queryClient.invalidateQueries({ queryKey: ['trayectoria'] });
                        queryClient.invalidateQueries({ queryKey: ['trayectoria-arbol'] });
                        queryClient.invalidateQueries({ queryKey: ['trayectorias'] });
                        addNotification('Período actualizado', 'success');
                        setMostrarEditar(false);
                        if (periodoActivo?.periodoId) {
                            cargarPeriodo(periodoActivo.periodoId);
                        }
                    });
                }}
                initialData={periodoActivo ? {
                    anio: periodoActivo.anio,
                    instancia: periodoActivo.instancia as 'Verano' | '1er Cuatrimestre' | '2do Cuatrimestre',
                    nombre: periodoActivo.nombre ?? '',
                } : null}
            />

            <NuevoPeriodoModal
                isOpen={mostrarNuevoSucesivo}
                onClose={() => setMostrarNuevoSucesivo(false)}
                onSuccess={(data) => {
                    if (!usuarioCarreraId || !trayectoria || !periodoId) return;
                    planificacionService.crearPeriodo({
                        ...data,
                        usuarioCarreraId,
                        trayectoriaId: trayectoria.trayectoriaId,
                        planificacionOrigenId: periodoId,
                    }).then((nuevoPeriodo) => {
                        queryClient.invalidateQueries({ queryKey: ['planificacion'] });
                        queryClient.invalidateQueries({ queryKey: ['trayectoria'] });
                        queryClient.invalidateQueries({ queryKey: ['trayectorias'] });
                        addNotification('Planificación sucesiva creada', 'success');
                        setMostrarNuevoSucesivo(false);
                        navigate(`/planificacion/${nuevoPeriodo.periodoId}`);
                    });
                }}
                trayectoriaId={trayectoria?.trayectoriaId}
                planificacionOrigenId={periodoId ?? undefined}
                origenAnio={periodoFull?.anio}
                origenInstancia={periodoFull?.instancia as 'Verano' | '1er Cuatrimestre' | '2do Cuatrimestre' | undefined}
            />

            <ExcepcionCorrelativasModal
                isOpen={mostrarExcepcion}
                onClose={() => setMostrarExcepcion(false)}
                estado={excepcion}
                loading={excepcionLoading}
                confirmando={activarExcepcion.isPending}
                desactivando={desactivarExcepcion.isPending}
                onConfirmar={() => {
                    if (!periodoId) return;
                    activarExcepcion.mutate(periodoId, {
                        onSuccess: () => setMostrarExcepcion(false),
                    });
                }}
                onDesactivar={() => {
                    if (!periodoId) return;
                    desactivarExcepcion.mutate(periodoId, {
                        onSuccess: () => setMostrarExcepcion(false),
                    });
                }}
            />

            <ConfirmarEliminacionModal
                isOpen={impactoState !== null}
                onClose={() => setImpactoState(null)}
                materiaNombre={impactoState?.materia.nombre ?? ''}
                materiaCodigo={impactoState?.materia.codigo ?? ''}
                periodoActualNombre={etiquetaPeriodo}
                impactadas={impactoState?.impactadas ?? []}
                onCascade={handleImpactoCascade}
            />

            <Modal
                isOpen={blocker.state === 'blocked'}
                onClose={() => {
                    if (blocker.state === 'blocked') blocker.reset();
                }}
                title="Cambios sin guardar"
                size="sm"
            >
                <p className="mb-6 text-text-subtle">
                    Tenés cambios sin guardar. Si salís ahora, se perderán. ¿Querés salir de la
                    planificación?
                </p>
                <div className="flex justify-end gap-2">
                    <Button
                        variant="ghost"
                        onClick={() => {
                            if (blocker.state === 'blocked') blocker.reset();
                        }}
                    >
                        Seguir editando
                    </Button>
                    <Button
                        variant="danger"
                        onClick={() => {
                            if (blocker.state !== 'blocked') return;
                            store.resetCeldas();
                            blocker.proceed();
                        }}
                    >
                        Salir sin guardar
                    </Button>
                </div>
            </Modal>
        </PageReveal>
    );
}

export default PlanificacionPage;

function PlanificacionSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-9 w-72 max-w-full" />
                    <Skeleton className="h-4 w-44" />
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-10 w-40" />
                    <Skeleton className="h-10 w-28" />
                </div>
            </div>
            <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
                <Skeleton className="hidden h-[560px] w-full lg:block" />
                <Skeleton className="h-[560px] w-full" />
            </div>
        </div>
    );
}
