import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { PageHeader } from '../components/layout/PageHeader';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';
import { ViewTransition } from '../components/motion/ViewTransition';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import { NuevoPeriodoModal } from '../components/planificacion/NuevoPeriodoModal';
import { PlanificacionCard } from '../components/planificacion/PlanificacionCard';
import { TrayectoriaCard } from '../components/planificacion/TrayectoriaCard';
import { useCarreraActiva } from '../hooks/useCarreras';
import { useTrayectoria } from '../hooks/useTrayectoria';
import { planificacionService } from '../services/planificacion.service';
import { useNotificationStore } from '../store/notification.store';
import type { CrearPeriodoDto } from '../types/planificacion.types';

type ModoPlanificacion = 'periodos' | 'trayectorias';

const nuevaTrayectoriaSchema = z.object({
    nombre: z
        .string()
        .trim()
        .min(1, 'El nombre es obligatorio')
        .max(150, 'Máximo 150 caracteres'),
});

type NuevaTrayectoriaFormData = z.infer<typeof nuevaTrayectoriaSchema>;

export function PlanificacionesPage() {
    const { usuarioCarreraId, carreraActiva, isLoading: cargandoCarrera } = useCarreraActiva();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const addNotification = useNotificationStore((s) => s.addNotification);
    const [searchParams, setSearchParams] = useSearchParams();
    const [mostrarNuevoPeriodo, setMostrarNuevoPeriodo] = useState(false);
    const [mostrarNuevaTrayectoria, setMostrarNuevaTrayectoria] = useState(false);

    const modo: ModoPlanificacion =
        searchParams.get('modo') === 'trayectorias' ? 'trayectorias' : 'periodos';

    const cambiarModo = (nuevo: ModoPlanificacion) => {
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (nuevo === 'trayectorias') next.set('modo', 'trayectorias');
                else next.delete('modo');
                return next;
            },
            { replace: true },
        );
    };

    const periodosQuery = useInfiniteQuery({
        queryKey: ['planificacion', 'periodos-paginado', usuarioCarreraId],
        queryFn: ({ pageParam }) =>
            planificacionService.listarPeriodosPaginado(usuarioCarreraId!, pageParam, 12, true),
        initialPageParam: 1,
        getNextPageParam: (lastPage) => {
            if (lastPage.page < lastPage.totalPages) {
                return lastPage.page + 1;
            }
            return undefined;
        },
        enabled: !!usuarioCarreraId,
    });

    const {
        trayectorias,
        trayectoriasLoading,
        trayectoriasError,
        crearTrayectoria,
    } = useTrayectoria(usuarioCarreraId);

    const formTrayectoria = useForm<NuevaTrayectoriaFormData>({
        resolver: zodResolver(nuevaTrayectoriaSchema),
        defaultValues: { nombre: '' },
    });

    const periodos = periodosQuery.data?.pages.flatMap((p) => p.data) ?? [];
    const isLoading =
        cargandoCarrera ||
        (modo === 'periodos' ? periodosQuery.isLoading : trayectoriasLoading);
    const error = modo === 'periodos' ? periodosQuery.error : trayectoriasError;

    const crearPeriodo = useMutation({
        mutationFn: (data: CrearPeriodoDto) => planificacionService.crearPeriodo(data),
        onSuccess: (nuevoPeriodo) => {
            queryClient.invalidateQueries({
                queryKey: ['planificacion', 'periodos-paginado', usuarioCarreraId],
            });
            queryClient.invalidateQueries({
                queryKey: ['planificacion', 'periodos', usuarioCarreraId],
            });
            addNotification('Planificación creada', 'success');
            navigate(`/planificacion/${nuevoPeriodo.periodoId}`);
        },
        onError: () => {
            addNotification('Error al crear la planificación', 'error');
        },
    });

    const cerrarModalTrayectoria = () => {
        setMostrarNuevaTrayectoria(false);
        formTrayectoria.reset();
    };

    if (isLoading) {
        return <PlanificacionesSkeleton />;
    }

    if (error) {
        return (
            <PageReveal className="space-y-6">
                <QueryError
                    error={error}
                    onRetry={() => {
                        if (modo === 'periodos') {
                            queryClient.invalidateQueries({
                                queryKey: ['planificacion', 'periodos-paginado', usuarioCarreraId],
                            });
                        } else {
                            queryClient.invalidateQueries({ queryKey: ['trayectorias', usuarioCarreraId] });
                        }
                    }}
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

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title="Planificación"
                meta={
                    carreraActiva?.carrera?.nombre && (
                        <span className="text-sm text-text-subtle">
                            {carreraActiva.carrera.nombre}
                        </span>
                    )
                }
                actions={
                    modo === 'periodos' ? (
                        <Button onClick={() => setMostrarNuevoPeriodo(true)}>
                            Nueva planificación
                        </Button>
                    ) : (
                        <Button onClick={() => setMostrarNuevaTrayectoria(true)}>
                            Nueva trayectoria
                        </Button>
                    )
                }
            />

            <RevealSection className="space-y-2">
                <SegmentedControl
                    ariaLabel="Modo de planificación"
                    value={modo}
                    onChange={cambiarModo}
                    options={[
                        { value: 'periodos', label: 'Período a período' },
                        { value: 'trayectorias', label: 'Trayectoria a largo plazo' },
                    ]}
                />
                <p className="text-sm text-text-muted">
                    Organizá un cuatrimestre puntual o encadená varios períodos con correlativas
                    que se desbloquean entre sí.
                </p>
            </RevealSection>

            <RevealSection className="space-y-6">
                <ViewTransition viewKey={modo} order={['periodos', 'trayectorias']} className="min-w-0">
                {modo === 'periodos' ? (
                    periodos.length === 0 ? (
                        <EmptyState
                            iconName="calendar"
                            title="No hay planificaciones"
                            description="Usá «Nueva planificación» para organizar los horarios de tu cuatrimestre."
                        />
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {periodos.map((periodo) => (
                                    <PlanificacionCard
                                        key={periodo.periodoId}
                                        periodo={periodo}
                                    />
                                ))}
                            </div>
                            {periodosQuery.hasNextPage && (
                                <div className="flex justify-center">
                                    <Button
                                        variant="outline"
                                        onClick={() => periodosQuery.fetchNextPage()}
                                        loading={periodosQuery.isFetchingNextPage}
                                    >
                                        Ver más
                                    </Button>
                                </div>
                            )}
                        </>
                    )
                ) : trayectorias.length === 0 ? (
                    <EmptyState
                        iconName="calendar"
                        title="No hay trayectorias"
                        description="Usá «Nueva trayectoria» para encadenar planificaciones a largo plazo."
                    />
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {trayectorias.map((trayectoria) => (
                            <TrayectoriaCard
                                key={trayectoria.trayectoriaId}
                                trayectoria={trayectoria}
                            />
                        ))}
                    </div>
                )}
                </ViewTransition>
            </RevealSection>

            <NuevoPeriodoModal
                isOpen={mostrarNuevoPeriodo}
                onClose={() => setMostrarNuevoPeriodo(false)}
                onSuccess={(data) => {
                    setMostrarNuevoPeriodo(false);
                    crearPeriodo.mutate({
                        usuarioCarreraId: usuarioCarreraId!,
                        anio: data.anio,
                        instancia: data.instancia,
                        nombre: data.nombre,
                    });
                }}
            />

            <Modal
                isOpen={mostrarNuevaTrayectoria}
                onClose={cerrarModalTrayectoria}
                title="Nueva trayectoria"
                size="sm"
            >
                <form
                    onSubmit={formTrayectoria.handleSubmit((data) => {
                        crearTrayectoria.mutate(
                            { usuarioCarreraId: usuarioCarreraId!, nombre: data.nombre },
                            { onSuccess: cerrarModalTrayectoria },
                        );
                    })}
                    noValidate
                    className="space-y-4"
                >
                    <Input
                        label="Nombre"
                        placeholder="Ej: Inteligencia Artificial, Redes…"
                        error={formTrayectoria.formState.errors.nombre?.message}
                        {...formTrayectoria.register('nombre')}
                    />
                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="ghost" onClick={cerrarModalTrayectoria}>
                            Cancelar
                        </Button>
                        <Button type="submit" loading={crearTrayectoria.isPending}>
                            Crear trayectoria
                        </Button>
                    </div>
                </form>
            </Modal>
        </PageReveal>
    );
}

export default PlanificacionesPage;

function PlanificacionesSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="space-y-2">
                <Skeleton className="h-9 w-48 max-w-full" />
                <Skeleton className="h-4 w-44" />
            </div>
            <div className="space-y-2">
                <Skeleton className="h-11 w-80 max-w-full" />
                <Skeleton className="h-4 w-full max-w-lg" />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                    <div
                        key={i}
                        className="rounded-card border border-hairline bg-bg-surface p-5"
                    >
                        <div className="space-y-4">
                            <div className="flex items-start justify-between gap-3">
                                <Skeleton className="h-5 w-36" />
                                <Skeleton className="h-5 w-24" />
                            </div>
                            <Skeleton className="h-4 w-44" />
                            <div className="border-t border-hairline pt-3">
                                <Skeleton className="h-4 w-full" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
