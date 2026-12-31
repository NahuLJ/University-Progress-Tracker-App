import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { Icon } from '../components/ui/Icon';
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
import { useCarreraStore } from '../store/carrera.store';
import { formatearFecha } from '../utils/formato';
import { PageHeader } from '../components/layout/PageHeader';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';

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
    const setUsuarioCarreraId = useCarreraStore((s) => s.setUsuarioCarreraId);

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

    const handleContinuarProgreso = () => {
        if (inscripcionActual) {
            setUsuarioCarreraId(inscripcionActual.usuarioCarreraId);
        }
    };

    if (isLoading) {
        return <CarreraDetailSkeleton />;
    }

    if (error) {
        return (
            <PageReveal className="space-y-6">
                <QueryError
                    error={error}
                    onRetry={() => queryClient.invalidateQueries({ queryKey: ['plan-estudios', parseInt(id!)] })}
                />
            </PageReveal>
        );
    }

    if (!planEstudios) {
        return (
            <PageReveal className="space-y-6">
                <EmptyState
                    iconName="search"
                    title="Carrera no encontrada"
                    description="La carrera que estás buscando no existe o no está disponible."
                    action={<ButtonLink to="/carreras" size="sm">Ver otras carreras</ButtonLink>}
                />
            </PageReveal>
        );
    }

    const aniosEstudios = planEstudios.anios.length;
    const materiasTotales = planEstudios.materias.length;
    const materiasCompletadas = planEstudios.materias.filter((materia: any) => materia.estadoUsuario === 'Completada').length;
    const porcentajeCarrera = materiasTotales > 0
        ? Math.round((materiasCompletadas / materiasTotales) * 100)
        : 0;
    const creditosTotales = planEstudios.materias.reduce(
        (total: number, materia: any) => total + (materia.creditos ?? 0),
        0,
    );

    const badgeEstado = inscripto ? (
        <Badge variant="success">Inscripto</Badge>
    ) : desinscripto ? (
        <Badge variant="warning">Desinscripto</Badge>
    ) : (
        <Badge variant="info">Disponible</Badge>
    );

    const accionesHero = inscripto ? (
        <>
            <ButtonLink
                to="/progreso"
                onClick={handleContinuarProgreso}
                className="w-full sm:w-auto"
            >
                Continuar progreso
            </ButtonLink>
            <DropdownMenu
                label="Acciones de inscripción"
                triggerContent={
                    <>
                        Acciones
                        <Icon name="chevron" className="h-4 w-4" />
                    </>
                }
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
                        onSelect: () =>
                            handleEliminarDefinitivo(
                                inscripcionActual!.usuarioCarreraId,
                                planEstudios.carrera.nombre,
                            ),
                    },
                ]}
            />
        </>
    ) : desinscripto ? (
        <>
            <Button
                onClick={() =>
                    handleReactivar(
                        inscripcionActual!.usuarioCarreraId,
                        planEstudios.carrera.nombre,
                    )
                }
                className="w-full sm:w-auto"
            >
                Volver a inscribirse
            </Button>
            <DropdownMenu
                label="Acciones de inscripción"
                triggerContent={
                    <>
                        Acciones
                        <Icon name="chevron" className="h-4 w-4" />
                    </>
                }
                items={[
                    {
                        label: 'Eliminar definitivamente',
                        icon: 'delete',
                        variant: 'danger',
                        onSelect: () =>
                            handleEliminarDefinitivo(
                                inscripcionActual!.usuarioCarreraId,
                                planEstudios.carrera.nombre,
                            ),
                    },
                ]}
            />
        </>
    ) : (
        <Button
            onClick={() => setMostrarInscribirModal(true)}
            className="w-full sm:w-auto"
        >
            Inscribirse a esta carrera
        </Button>
    );

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title={planEstudios.carrera.nombre}
                description={planEstudios.carrera.descripcion ?? undefined}
                backTo="/carreras"
                backLabel="Volver a carreras"
                status={
                    <>
                        {badgeEstado}
                        {inscripto && (
                            <Badge
                                variant="info"
                                size="sm"
                                className="font-mono tabular-nums"
                            >
                                {porcentajeCarrera}% completo
                            </Badge>
                        )}
                    </>
                }
                meta={
                    <>
                        <span className="text-sm text-text-subtle">
                            {aniosEstudios} {aniosEstudios === 1 ? 'año' : 'años'} de estudios
                        </span>
                        <span className="text-text-muted" aria-hidden="true">·</span>
                        <span className="text-sm text-text-subtle">
                            {materiasTotales} {materiasTotales === 1 ? 'materia' : 'materias'}
                        </span>
                        <span className="text-text-muted" aria-hidden="true">·</span>
                        <span className="text-sm text-text-subtle">
                            {creditosTotales} créditos totales
                        </span>
                        {(inscripto || desinscripto) && (
                            <>
                                <span className="text-text-muted" aria-hidden="true">·</span>
                                <span className="text-sm text-text-subtle">
                                    Inicio: {formatearFecha(inscripcionActual?.fechaInicio)}
                                </span>
                            </>
                        )}
                    </>
                }
                actions={accionesHero}
            />

            {configCreditos?.sistemaCreditos && (
                <RevealSection>
                    <SistemaCreditosCard config={configCreditos} />
                </RevealSection>
            )}

            <RevealSection>
                <PlanViewer
                    planEstudios={planEstudios}
                    storageKey="carrera-detail-vista"
                    vistaPorDefecto="arbol"
                    mostrarNota={false}
                />
            </RevealSection>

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

            <Modal
                isOpen={!!confirmDelete}
                onClose={() => setConfirmDelete(null)}
                title="Eliminar inscripción definitivamente"
                size="md"
            >
                <div className="space-y-4">
                    <p>
                        ¿Estás seguro de que querés eliminar definitivamente tu inscripción a <strong>{confirmDelete?.carreraNombre}</strong>?
                    </p>
                    <p className="text-sm text-text-subtle">
                        Eliminar definitivamente borra tu inscripción, todo tu progreso académico y las planificaciones asociadas a esta carrera. En cambio, desinscribirse conserva tu progreso y podés volver a inscribirte más adelante. <strong className="text-text-default">Esta acción no se puede deshacer.</strong>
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

            <Modal
                isOpen={!!confirmReactivar}
                onClose={() => setConfirmReactivar(null)}
                title="Volver a inscribirse"
                size="sm"
            >
                <div className="space-y-4">
                    <p>
                        ¿Estás seguro de que querés volver a inscribirte en <strong>{confirmReactivar?.carreraNombre}</strong>?
                    </p>
                    <p className="text-sm text-text-subtle">
                        Tu progreso guardado y tu fecha de inicio se mantienen.
                    </p>
                    <div className="flex justify-end gap-2 pt-4">
                        <Button
                            variant="ghost"
                            onClick={() => setConfirmReactivar(null)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleReactivarConfirmed}
                        >
                            Confirmar
                        </Button>
                    </div>
                </div>
            </Modal>
        </PageReveal>
    );
}

function CarreraDetailSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="space-y-2">
                <Skeleton className="h-8 w-64 max-w-full" />
                <Skeleton className="h-4 w-96 max-w-full" />
                <Skeleton className="h-4 w-80 max-w-full" />
            </div>
            <Card padding="none">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-11 w-64 max-w-full rounded-control sm:h-10" />
                </div>
                <div className="space-y-2 p-4">
                    {[...Array(6)].map((_, i) => (
                        <Skeleton key={i} className="h-14 w-full" />
                    ))}
                </div>
            </Card>
        </div>
    );
}
