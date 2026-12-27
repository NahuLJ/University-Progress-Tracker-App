import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { Icon } from '../components/ui/Icon';
import { PageHeader } from '../components/layout/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import { useCarreraActiva } from '../hooks/useCarreras';
import { useArbolTrayectoria, useTrayectoria } from '../hooks/useTrayectoria';
import { planificacionService } from '../services/planificacion.service';
import { useNotificationStore } from '../store/notification.store';
import { ArbolTrayectoria } from '../components/planificacion/ArbolTrayectoria';
import { NuevoPeriodoModal } from '../components/planificacion/NuevoPeriodoModal';
import type { CrearPeriodoDto } from '../types/planificacion.types';

const editarTrayectoriaSchema = z.object({
    nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(150),
});

type EditarTrayectoriaFormData = z.infer<typeof editarTrayectoriaSchema>;

export function TrayectoriaPage() {
    const { id } = useParams<{ id: string }>();
    const trayectoriaId = id ? parseInt(id, 10) : null;
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const addNotification = useNotificationStore((s) => s.addNotification);
    const { usuarioCarreraId, carreraActiva, isLoading: cargandoCarrera } = useCarreraActiva();
    const { eliminarTrayectoria, actualizarTrayectoria } = useTrayectoria(usuarioCarreraId);

    const [mostrarNuevoPeriodo, setMostrarNuevoPeriodo] = useState(false);
    const [mostrarEliminar, setMostrarEliminar] = useState(false);
    const [mostrarEditar, setMostrarEditar] = useState(false);
    const [origenSeleccionado, setOrigenSeleccionado] = useState<number | undefined>(undefined);

    const editarForm = useForm<EditarTrayectoriaFormData>({
        resolver: zodResolver(editarTrayectoriaSchema),
        defaultValues: { nombre: '' },
    });

    const { data: trayectoria, isLoading: trayectoriaLoading, error: trayectoriaError } = useQuery({
        queryKey: ['trayectoria', trayectoriaId],
        queryFn: () => {
            if (!trayectoriaId) return null;
            return planificacionService.listarPlanificacionesDeTrayectoria(trayectoriaId);
        },
        enabled: !!trayectoriaId,
    });

    const { data: arbol } = useArbolTrayectoria(trayectoriaId);

    const { data: trayectoriasList } = useQuery({
        queryKey: ['trayectorias', usuarioCarreraId],
        queryFn: () => {
            if (!usuarioCarreraId) return [];
            return planificacionService.listarTrayectorias(usuarioCarreraId);
        },
        enabled: !!usuarioCarreraId,
    });

    const trayectoriaNombre = trayectoriasList?.find((t) => t.trayectoriaId === trayectoriaId)?.nombre ?? 'Trayectoria';

    useEffect(() => {
        if (trayectoriasList && trayectoriaId && !trayectoriasList.some((t) => t.trayectoriaId === trayectoriaId)) {
            navigate('/planificaciones?modo=trayectorias', { replace: true });
        }
    }, [trayectoriasList, trayectoriaId, navigate]);

    useEffect(() => {
        const root = document.documentElement;
        const body = document.body;
        const previousRootOverflow = root.style.overflow;
        const previousBodyOverflow = body.style.overflow;
        root.classList.add('scrollbar-none');
        body.classList.add('scrollbar-none');
        root.style.overflow = 'hidden';
        body.style.overflow = 'hidden';
        return () => {
            root.classList.remove('scrollbar-none');
            body.classList.remove('scrollbar-none');
            root.style.overflow = previousRootOverflow;
            body.style.overflow = previousBodyOverflow;
        };
    }, []);

    const planificaciones = trayectoria ?? [];
    const sortedPlanificaciones = [...planificaciones].sort((a, b) => {
        const orden: Record<string, number> = { Verano: 0, '1er Cuatrimestre': 1, '2do Cuatrimestre': 2 };
        if (a.anio !== b.anio) return a.anio - b.anio;
        return (orden[a.instancia] ?? 0) - (orden[b.instancia] ?? 0);
    });
    const origenPeriod = origenSeleccionado
        ? sortedPlanificaciones.find((p) => p.periodoId === origenSeleccionado)
        : undefined;

    const handleContinuar = (origenId?: number) => {
        setOrigenSeleccionado(origenId);
        setMostrarNuevoPeriodo(true);
    };

    const handleCrearSucesivo = (data: { anio: number; instancia: string; nombre: string; trayectoriaId?: number; planificacionOrigenId?: number }) => {
        if (!usuarioCarreraId || !trayectoriaId) return;
        const payload: CrearPeriodoDto = {
            usuarioCarreraId,
            anio: data.anio,
            instancia: data.instancia as CrearPeriodoDto['instancia'],
            nombre: data.nombre,
            trayectoriaId,
            planificacionOrigenId: origenSeleccionado,
        };
        planificacionService.crearPeriodo(payload).then((nuevoPeriodo) => {
            queryClient.invalidateQueries({ queryKey: ['trayectoria', trayectoriaId] });
            queryClient.invalidateQueries({ queryKey: ['trayectoria-arbol', trayectoriaId] });
            queryClient.invalidateQueries({ queryKey: ['trayectorias', usuarioCarreraId] });
            queryClient.invalidateQueries({ queryKey: ['planificacion'] });
            addNotification('Planificación sucesiva creada', 'success');
            setMostrarNuevoPeriodo(false);
            setOrigenSeleccionado(undefined);
            navigate(`/planificacion/${nuevoPeriodo.periodoId}`);
        });
    };

    const handleEliminar = () => {
        if (!trayectoriaId) return;
        eliminarTrayectoria.mutate(trayectoriaId, {
            onSuccess: () => {
                setMostrarEliminar(false);
                navigate('/planificaciones?modo=trayectorias', { replace: true });
            },
        });
    };

    const handleEditar = () => {
        editarForm.reset({ nombre: trayectoriaNombre });
        setMostrarEditar(true);
    };

    const handleGuardarEdicion = (data: EditarTrayectoriaFormData) => {
        if (!trayectoriaId) return;
        actualizarTrayectoria.mutate(
            { id: trayectoriaId, data },
            {
                onSuccess: () => {
                    setMostrarEditar(false);
                },
            },
        );
    };

    const periodosLoading = cargandoCarrera || trayectoriaLoading;

    if (periodosLoading) {
        return <TrayectoriaSkeleton />;
    }

    if (trayectoriaError) {
        return (
            <QueryError
                error={trayectoriaError}
                onRetry={() => queryClient.invalidateQueries({ queryKey: ['trayectoria', trayectoriaId] })}
            />
        );
    }

    if (!usuarioCarreraId) {
        return (
            <EmptyState
                iconName="calendar"
                title="No tenés carreras registradas"
                description="Inscribite a una carrera para gestionar trayectorias."
                action={
                    <Link to="/carreras" className="btn-primary">
                        Ver carreras
                    </Link>
                }
            />
        );
    }

    return (
        <div className="flex h-[calc(100dvh-7rem-env(safe-area-inset-top))] flex-col gap-6 overflow-hidden md:h-[calc(100dvh-4rem)]">
            <PageHeader
                className="shrink-0"
                backTo="/planificaciones?modo=trayectorias"
                backLabel="Volver a planificación"
                title={trayectoriaNombre}
                meta={
                    <>
                        {carreraActiva?.carrera?.nombre && (
                            <span className="text-sm text-text-subtle">
                                {carreraActiva.carrera.nombre}
                            </span>
                        )}
                        <span className="text-sm text-text-muted">
                            {sortedPlanificaciones.length}{' '}
                            {sortedPlanificaciones.length === 1 ? 'período' : 'períodos'}
                        </span>
                    </>
                }
                actions={
                    <DropdownMenu
                        label="Acciones de la trayectoria"
                        triggerContent={
                            <>
                                Acciones
                                <Icon name="chevron" className="h-4 w-4" />
                            </>
                        }
                        items={[
                            {
                                label: 'Editar trayectoria',
                                icon: 'edit',
                                onSelect: handleEditar,
                            },
                            {
                                label: 'Eliminar trayectoria',
                                icon: 'delete',
                                variant: 'danger',
                                onSelect: () => setMostrarEliminar(true),
                            },
                        ]}
                    />
                }
            />

            {sortedPlanificaciones.length === 0 ? (
                <EmptyState
                    iconName="calendar"
                    title="Trayectoria vacía"
                    description="Agregá planificaciones para comenzar a planificar tus materias sucesivamente."
                    action={
                        <Button onClick={() => handleContinuar(undefined)}>
                            Crear primera planificación
                        </Button>
                    }
                />
            ) : arbol && arbol.periodo ? (
                <div className="min-h-0 flex-1">
                    <ArbolTrayectoria
                        nodo={arbol}
                        onNavigate={(pid) => navigate(`/planificacion/${pid}`)}
                        onContinuar={handleContinuar}
                    />
                </div>
            ) : (
                <Skeleton className="h-72 w-full" />
            )}

            <Modal
                isOpen={mostrarEditar}
                onClose={() => setMostrarEditar(false)}
                title="Editar trayectoria"
                size="sm"
            >
                <form onSubmit={editarForm.handleSubmit(handleGuardarEdicion)} noValidate className="space-y-4">
                    <Input
                        label="Nombre"
                        placeholder="Ej: Inteligencia Artificial, Redes…"
                        error={editarForm.formState.errors.nombre?.message}
                        {...editarForm.register('nombre')}
                    />
                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="ghost" onClick={() => setMostrarEditar(false)}>
                            Cancelar
                        </Button>
                        <Button type="submit" loading={actualizarTrayectoria.isPending}>
                            Guardar cambios
                        </Button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={mostrarEliminar}
                onClose={() => setMostrarEliminar(false)}
                title="Eliminar trayectoria"
                size="sm"
            >
                <p className="text-text-subtle mb-6">
                    ¿Eliminar la trayectoria <strong className="text-text-default">{trayectoriaNombre}</strong>? Se eliminarán también todas sus planificaciones asociadas. Esta acción no se puede deshacer.
                </p>
                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setMostrarEliminar(false)}>
                        Cancelar
                    </Button>
                    <Button
                        variant="danger"
                        onClick={handleEliminar}
                        loading={eliminarTrayectoria.isPending}
                    >
                        Eliminar trayectoria
                    </Button>
                </div>
            </Modal>

            <NuevoPeriodoModal
                isOpen={mostrarNuevoPeriodo}
                onClose={() => { setMostrarNuevoPeriodo(false); setOrigenSeleccionado(undefined); }}
                onSuccess={handleCrearSucesivo}
                trayectoriaId={trayectoriaId ?? undefined}
                planificacionOrigenId={origenSeleccionado}
                origenAnio={origenPeriod?.anio}
                origenInstancia={origenPeriod?.instancia as 'Verano' | '1er Cuatrimestre' | '2do Cuatrimestre' | undefined}
            />
        </div>
    );
}

export default TrayectoriaPage;

function TrayectoriaSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-9 w-64 max-w-full" />
                    <Skeleton className="h-4 w-40" />
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-10 w-44" />
                    <Skeleton className="h-10 w-28" />
                </div>
            </div>
            <Skeleton className="h-80 w-full" />
        </div>
    );
}
