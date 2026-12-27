import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { PlanViewer } from '../components/carrera/PlanViewer';
import { InscribirCarreraModal } from '../components/carrera/InscribirCarreraModal';
import { DesinscribirCarreraModal } from '../components/carrera/DesinscribirCarreraModal';
import { usePlanEstudios } from '../hooks/usePlanEstudios';
import { useCarreras, useDesinscribirCarrera, useReactivarCarrera, useEliminarCarreraDefinitivamente } from '../hooks/useCarreras';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { Modal } from '../components/ui/Modal';
import { creditosService } from '../services/creditos.service';
import { SistemaCreditosCard } from '../components/creditos/SistemaCreditosCard';
import { useAuthStore } from '../store/auth.store';
import { formatearFecha } from '../utils/formato';
import { PageHeader } from '../components/layout/PageHeader';
import { DropdownMenu } from '../components/ui/DropdownMenu';

export function CarreraDetailPage() {
    const { id } = useParams<{ id: string }>();
    const [mostrarInscribirModal, setMostrarInscribirModal] = useState(false);
    const [mostrarDesinscribirModal, setMostrarDesinscribirModal] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState<{ usuarioCarreraId: number; carreraNombre: string } | null>(null);
    const [confirmReactivar, setConfirmReactivar] = useState<{ usuarioCarreraId: number; carreraNombre: string } | null>(null);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    const usuarioCarrera = useCarreras();
    const desinscribirCarrera = useDesinscribirCarrera();
    const reactivarCarrera = useReactivarCarrera();
    const eliminarCarreraDefinitivamente = useEliminarCarreraDefinitivamente();

    const inscripcionActual = usuarioCarrera.data?.find(c => c.carrera?.carreraId === parseInt(id!));
    const inscripto = inscripcionActual?.activo === true;
    const desinscripto = inscripcionActual?.activo === false;

    const authUsuario = useAuthStore((s) => s.usuario);
    const usuarioId = authUsuario?.id ?? authUsuario?.usuarioId;

    const {
        data: planEstudios,
        isLoading,
        error,
        refetch,
    } = usePlanEstudios(parseInt(id!), usuarioId);

    const carreraIdNum = parseInt(id!);
    const { data: configCreditos } = useQuery({
        queryKey: ['creditos', 'carrera', carreraIdNum, usuarioId],
        queryFn: () =>
            creditosService.obtenerConfiguracionCarrera(
                carreraIdNum,
                usuarioId,
            ),
        enabled: !!carreraIdNum,
    });

    const queryClient = useQueryClient();

    const handleDesinscribirConfirmado = () => {
        if (!inscripcionActual) return;
        desinscribirCarrera.mutate(inscripcionActual.usuarioCarreraId, {
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['carreras'] });
                queryClient.invalidateQueries({ queryKey: ['plan-estudios', parseInt(id!)] });
                setMostrarDesinscribirModal(false);
            },
        });
    };

    const handleReactivar = (usuarioCarreraId: number, carreraNombre: string) => {
        setConfirmReactivar({ usuarioCarreraId, carreraNombre });
    };

    const handleReactivarConfirmed = () => {
        if (!confirmReactivar) return;
        reactivarCarrera.mutate(confirmReactivar.usuarioCarreraId, {
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['carreras'] });
                queryClient.invalidateQueries({ queryKey: ['plan-estudios', parseInt(id!)] });
                setConfirmReactivar(null);
            },
        });
    };

    const handleEliminarDefinitivo = (usuarioCarreraId: number, carreraNombre: string) => {
        setConfirmDelete({ usuarioCarreraId, carreraNombre });
    };

    const handleConfirmDelete = () => {
        if (!confirmDelete) return;
        eliminarCarreraDefinitivamente.mutate(confirmDelete.usuarioCarreraId, {
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['carreras'] });
                queryClient.invalidateQueries({ queryKey: ['plan-estudios', parseInt(id!)] });
                setConfirmDelete(null);
            },
        });
    };

    if (isLoading) {
        return <CarreraDetailSkeleton />;
    }

    if (error) {
        return (
            <QueryError
                error={error}
                onRetry={() => queryClient.invalidateQueries({ queryKey: ['plan-estudios', parseInt(id!)] })}
            />
        );
    }

    if (!planEstudios) {
        return (
            <EmptyState
                iconName="search"
                title="Carrera no encontrada"
                description="La carrera que estás buscando no existe o no está disponible."
                action={<ButtonLink to="/carreras" size="sm">Ver otras carreras</ButtonLink>}
            />
        );
    }

    const materiasTotales = planEstudios.materias.length;
    const materiasCompletadas = planEstudios.materias.filter((materia: any) => materia.estadoUsuario === 'Completada').length;
    const porcentajeCarrera = materiasTotales > 0
        ? Math.round((materiasCompletadas / materiasTotales) * 100)
        : 0;
    const creditosObtenidos = planEstudios.materias
        .filter((materia: any) => materia.estadoUsuario === 'Completada')
        .reduce((total: number, materia: any) => total + (materia.creditos ?? 0), 0);

    return (
        <div className="space-y-6">
            <PageHeader
                title={planEstudios.carrera.nombre}
                description={planEstudios.carrera.descripcion ?? undefined}
                backTo="/carreras"
                backLabel="Volver a carreras"
            />
            <Card padding="md">
                <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-start">
                    <div className="flex flex-wrap items-center gap-3">
                        <Badge variant="info" size="sm" className="font-mono tabular-nums">
                            {porcentajeCarrera}% completo
                        </Badge>
                        <span className="text-sm text-text-subtle">
                            {creditosObtenidos} créditos obtenidos
                        </span>
                    </div>
                    <div className="text-right">
                        {inscripto ? (
                            <div className="flex flex-col items-end gap-2">
                                <Badge variant="success" className="mb-2 w-fit">
                                    Inscripto
                                </Badge>
                                <p className="text-sm text-text-muted">
                                    Fecha: {formatearFecha(inscripcionActual?.fechaInicio)}
                                </p>
                            </div>
                        ) : desinscripto ? (
                            <div className="flex flex-col items-end gap-2">
                                <Badge variant="warning" className="mb-2 w-fit">
                                    Desinscripto
                                </Badge>
                                <p className="text-sm text-text-muted">
                                    Fecha: {formatearFecha(inscripcionActual?.fechaInicio)}
                                </p>
                            </div>
                        ) : (
                            <Button
                                variant="success"
                                onClick={() => setMostrarInscribirModal(true)}
                            >
                                Inscribirse a esta carrera
                            </Button>
                        )}
                    </div>
                </div>

                <div className="mt-5 flex flex-col gap-4 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 text-sm leading-relaxed text-text-subtle">
                        {planEstudios.anios.length} años de estudios
                        • {planEstudios.anios.reduce((acc: number, anio: { cuatrimestres: any[] }) => acc + anio.cuatrimestres.reduce((acc2: number, cuat: { materias: any[] }) => acc2 + cuat.materias.length, 0), 0)} materias totales
                        • {planEstudios.materias.reduce((acc: number, m: { creditos: number }) => acc + m.creditos, 0)} créditos totales
                    </div>
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                        {inscripto && (
                            <>
                                <ButtonLink to="/progreso" className="text-sm">
                                    Continuar progreso
                                </ButtonLink>
                                <DropdownMenu
                                    label="Más acciones de inscripción"
                                    triggerContent="Acciones"
                                    items={[
                                        {
                                            label: 'Desinscribirse',
                                            icon: 'close',
                                            onSelect: () => setMostrarDesinscribirModal(true),
                                        },
                                        {
                                            label: 'Eliminar definitivamente',
                                            icon: 'delete',
                                            variant: 'danger',
                                            onSelect: () => handleEliminarDefinitivo(inscripcionActual!.usuarioCarreraId, planEstudios.carrera.nombre),
                                        },
                                    ]}
                                />
                            </>
                        )}
                        {desinscripto && (
                            <>
                                <Button
                                    variant="warning"
                                    onClick={() => handleReactivar(inscripcionActual!.usuarioCarreraId, planEstudios.carrera.nombre)}
                                    className="text-sm"
                                >
                                    Volver a inscribirse
                                </Button>
                                <DropdownMenu
                                    label="Más acciones de inscripción"
                                    triggerContent="Acciones"
                                    items={[
                                        {
                                            label: 'Eliminar definitivamente',
                                            icon: 'delete',
                                            variant: 'danger',
                                            onSelect: () => handleEliminarDefinitivo(inscripcionActual!.usuarioCarreraId, planEstudios.carrera.nombre),
                                        },
                                    ]}
                                />
                            </>
                        )}
                    </div>
                </div>
            </Card>

            {configCreditos?.sistemaCreditos && (
                <SistemaCreditosCard config={configCreditos} />
            )}

            <PlanViewer
                planEstudios={planEstudios}
                storageKey="carrera-detail-vista"
                vistaPorDefecto="arbol"
                mostrarNota={false}
            />

<InscribirCarreraModal
    isOpen={mostrarInscribirModal}
    onClose={() => setMostrarInscribirModal(false)}
    onSuccess={() => {
        setMostrarInscribirModal(false);
        refetch();
    }}
    carreraId={parseInt(id!)}
    carreraNombre={planEstudios?.carrera.nombre || ''}
/>

<DesinscribirCarreraModal
    isOpen={mostrarDesinscribirModal}
    onClose={() => setMostrarDesinscribirModal(false)}
    onSuccess={handleDesinscribirConfirmado}
    carreraNombre={planEstudios?.carrera.nombre || ''}
/>

<Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Eliminar inscripción definitivamente" size="md">
    <div className="space-y-4">
        <p>
            ¿Estás seguro de que querés eliminar definitivamente tu inscripción a <strong>{confirmDelete?.carreraNombre}</strong>?
        </p>
        <p className="text-sm text-text-subtle">
            Esto eliminará todo tu progreso académico y planificación asociada a esta carrera. <strong>Esta acción no se puede deshacer.</strong>
        </p>
        <div className="flex justify-end gap-2 pt-4">
            <Button
                variant="ghost"
                onClick={() => setConfirmDelete(null)}
            >
                Cancelar
            </Button>
            <Button
                variant="danger"
                onClick={handleConfirmDelete}
            >
                Eliminar definitivamente
            </Button>
        </div>
    </div>
</Modal>

<Modal isOpen={!!confirmReactivar} onClose={() => setConfirmReactivar(null)} title="Volver a inscribirse" size="sm">
    <div className="space-y-4">
        <p>
            ¿Estás seguro de que querés volver a inscribirte en <strong>{confirmReactivar?.carreraNombre}</strong>?
        </p>
        <div className="flex justify-end gap-2 pt-4">
            <Button
                variant="ghost"
                onClick={() => setConfirmReactivar(null)}
            >
                Cancelar
            </Button>
            <Button
                variant="warning"
                onClick={handleReactivarConfirmed}
            >
                Confirmar
            </Button>
        </div>
    </div>
</Modal>

        </div>
    );
}

function CarreraDetailSkeleton() {
    return (
        <div className="space-y-6">
            <Card>
                <Skeleton className="h-8 w-64 mb-4" />
                <Skeleton className="h-4 w-96 mb-4" />
                <div className="flex justify-between items-start">
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-3 w-64" />
                    </div>
                    <Skeleton className="h-20 w-32" />
                </div>
            </Card>
            <Card>
                <Skeleton className="h-8 w-48 mb-4" />
                <div className="space-y-3">
                    {[...Array(10)].map((_, i) => (
                        <div key={i} className="flex gap-4 py-3 border-b">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-4 w-64" />
                            <Skeleton className="h-4 w-16" />
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-4 w-16" />
                            <Skeleton className="h-4 w-12" />
                        </div>
                    ))}
                </div>
            </Card>
        </div>
    );
}