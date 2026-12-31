import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { Skeleton } from '../components/ui/Skeleton';
import { Metric } from '../components/ui/Metric';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { PageHeader } from '../components/layout/PageHeader';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import { PlanViewer } from '../components/carrera/PlanViewer';
import { CaminoPlanificaciones } from '../components/planificacion/CaminoPlanificaciones';
import { useProgresoPlanificacion } from '../hooks/useProgresoPlanificacion';
import { cn } from '../utils/cn';
import { ButtonLink } from '../components/ui/ButtonLink';
import type {
    MateriaPlanEstudios,
    PlanEstudios,
} from '../types/carrera.types';
import type {
    MateriaProgresoPlanificacion,
    ProgresoPlanificacionResponse,
} from '../types/progresoPlanificacion.types';

function adaptarMateria(
    materia: MateriaProgresoPlanificacion,
): MateriaPlanEstudios {
    const {
        estado,
        periodoCompletado,
        correlativas,
        esCorrelativaDe,
        ...resto
    } = materia;

    return {
        ...resto,
        estadoUsuario: null,
        estadoSimulado: estado,
        periodoCompletado,
        nota: null,
        tipoAprobacion: null,
        correlativas: correlativas.map((correlativa) => {
            const {
                estado: estadoCorrelativa,
                periodoCompletado: periodoCorrelativa,
                ...restoCorrelativa
            } = correlativa;
            return {
                ...restoCorrelativa,
                estadoUsuario: null,
                estadoSimulado: estadoCorrelativa,
                periodoCompletado: periodoCorrelativa,
                nota: null,
                tipoAprobacion: null,
            };
        }),
        esCorrelativaDe: esCorrelativaDe.map((dependiente) => {
            const {
                estado: estadoDependiente,
                periodoCompletado: periodoDependiente,
                ...restoDependiente
            } = dependiente;
            return {
                ...restoDependiente,
                estadoUsuario: null,
                estadoSimulado: estadoDependiente,
                periodoCompletado: periodoDependiente,
                nota: null,
                tipoAprobacion: null,
            };
        }),
    };
}

function adaptarPlanEstudios(
    data: ProgresoPlanificacionResponse,
    materias: MateriaPlanEstudios[],
    materiasPorId: Map<number, MateriaPlanEstudios>,
): PlanEstudios {
    return {
        carrera: {
            carreraId: data.carrera.carreraId,
            nombre: data.carrera.nombre,
            descripcion: data.carrera.descripcion,
            duracionAnios: data.carrera.duracionAnios ?? 0,
        },
        materias,
        anios: data.anios.map((anio) => ({
            anio: anio.anio,
            cuatrimestres: anio.cuatrimestres.map((cuatrimestre) => ({
                cuatrimestre: cuatrimestre.cuatrimestre,
                materias: cuatrimestre.materias.map(
                    (materia) =>
                        materiasPorId.get(materia.materiaId) ??
                        adaptarMateria(materia),
                ),
            })),
        })),
    };
}

const METRICA_CLASES = [
    'pb-4 pr-4 sm:pb-0',
    'border-l border-hairline pb-4 pl-4 sm:pb-0 sm:pr-4',
    'border-t border-hairline pr-4 pt-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pr-4 sm:pt-0',
    'border-l border-t border-hairline pl-4 pt-4 sm:border-t-0 sm:pl-4 sm:pt-0',
];

export function ProgresoPlanificacionPage() {
    const { id } = useParams<{ id: string }>();
    const periodoId =
        id && !Number.isNaN(Number(id)) ? Number(id) : null;

    const { data, isLoading, error, refetch } =
        useProgresoPlanificacion(periodoId);

    const materias = useMemo(
        () => (data ? data.materias.map(adaptarMateria) : []),
        [data],
    );
    const materiasPorId = useMemo(
        () => new Map(materias.map((materia) => [materia.materiaId, materia])),
        [materias],
    );
    const planEstudios = useMemo(
        () =>
            data
                ? adaptarPlanEstudios(data, materias, materiasPorId)
                : null,
        [data, materias, materiasPorId],
    );

    if (!periodoId) {
        return (
            <PageReveal className="space-y-6">
                <EmptyState
                    iconName="calendar"
                    title="Planificación no encontrada"
                    description="La planificación que buscás no existe o fue eliminada."
                    action={
                        <ButtonLink to="/planificaciones" size="sm">
                            Ver planificaciones
                        </ButtonLink>
                    }
                />
            </PageReveal>
        );
    }

    if (isLoading) {
        return <ProgresoPlanificacionSkeleton />;
    }

    if (error) {
        const status = (
            error as { response?: { status?: number } }
        )?.response?.status;

        if (status === 400) {
            return (
                <PageReveal className="space-y-6">
                    <EmptyState
                        iconName="calendar"
                        title="Planificación sin trayectoria"
                        description="El progreso del plan solo está disponible para planificaciones que pertenecen a una trayectoria."
                        action={
                            <ButtonLink to={`/planificacion/${periodoId}`} size="sm">
                                Volver a la planificación
                            </ButtonLink>
                        }
                    />
                </PageReveal>
            );
        }

        if (status === 404) {
            return (
                <PageReveal className="space-y-6">
                    <EmptyState
                        iconName="calendar"
                        title="Planificación no encontrada"
                        description="La planificación que buscás no existe o fue eliminada."
                        action={
                            <ButtonLink to="/planificaciones" size="sm">
                                Ver planificaciones
                            </ButtonLink>
                        }
                    />
                </PageReveal>
            );
        }

        return (
            <PageReveal className="space-y-6">
                <QueryError error={error} onRetry={() => refetch()} />
            </PageReveal>
        );
    }

    if (!data || !planEstudios) {
        return (
            <PageReveal className="space-y-6">
                <QueryError error={new Error('No se pudo cargar el progreso del plan')} onRetry={() => refetch()} />
            </PageReveal>
        );
    }

    const { planificacion, camino, resumen } = data;

    const creditosTotales = materias.reduce(
        (total, materia) => total + materia.creditos,
        0,
    );
    const creditosCompletados = materias
        .filter(
            (materia) =>
                materia.estadoSimulado === 'Completada' ||
                materia.estadoSimulado === 'CompletadaEnPeriodo',
        )
        .reduce((total, materia) => total + materia.creditos, 0);

    const completadasTotales = resumen.completadas + resumen.completadasEnPeriodo;
    const metricas = [
        {
            label: 'Completadas',
            value: String(completadasTotales),
            hint: `Completadas en período: ${resumen.completadasEnPeriodo}`,
            valueClassName: 'text-status-success',
        },
        {
            label: 'En proceso',
            value: String(resumen.enProceso),
            valueClassName: 'text-status-warning',
        },
        {
            label: 'Pendientes',
            value: String(resumen.pendientes),
            valueClassName: 'text-text-subtle',
        },
        {
            label: 'Créditos',
            value: `${creditosCompletados}/${creditosTotales}`,
            hint: 'al finalizar el período',
        },
    ];

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                backTo={`/planificacion/${periodoId}`}
                backLabel="Volver a la planificación"
                breadcrumb={
                    <Breadcrumb
                        items={[
                            { label: 'Planificación', to: '/planificaciones?modo=trayectorias' },
                            {
                                label: planificacion.trayectoria.nombre,
                                to: `/trayectoria/${planificacion.trayectoria.trayectoriaId}`,
                            },
                            { label: planificacion.etiqueta },
                            { label: 'Progreso' },
                        ]}
                    />
                }
                title="Progreso del plan"
                description={`Al finalizar ${planificacion.etiqueta} · ${planificacion.nombre}`}
                meta={
                    <>
                        <span className="badge badge-info">Progreso simulado</span>
                        <span className="text-sm text-text-muted">
                            No modifica tu progreso real ni guarda cambios.
                        </span>
                    </>
                }
            />

            <RevealSection>
                <section
                    aria-label="Camino y resumen de la simulación"
                    className="rounded-card border border-hairline bg-bg-surface"
                >
                    <div className="border-b border-hairline px-4 py-4 sm:px-5">
                        <h2 className="label mb-3">Camino de planificaciones</h2>
                        <CaminoPlanificaciones camino={camino} />
                    </div>
                    <dl className="grid grid-cols-2 px-4 py-4 sm:grid-cols-4 sm:px-5">
                        {metricas.map((metrica, index) => (
                            <Metric
                                key={metrica.label}
                                label={metrica.label}
                                value={metrica.value}
                                hint={metrica.hint}
                                valueClassName={cn(metrica.valueClassName)}
                                className={cn(METRICA_CLASES[index])}
                            />
                        ))}
                    </dl>
                </section>
            </RevealSection>

            <RevealSection>
                <PlanViewer
                    planEstudios={planEstudios}
                    storageKey="planificacion-progreso-vista"
                    vistaPorDefecto="correlativas"
                    mostrarNota={false}
                    mostrarTipoAprobacion={false}
                />
            </RevealSection>
        </PageReveal>
    );
}

export default ProgresoPlanificacionPage;

function ProgresoPlanificacionSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="space-y-2">
                <Skeleton className="h-4 w-64 max-w-full" />
                <Skeleton className="h-9 w-56 max-w-full" />
                <Skeleton className="h-4 w-72 max-w-full" />
                <div className="flex items-center gap-2 pt-2">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-60 max-w-full" />
                </div>
            </div>
            <Skeleton className="h-44 w-full rounded-card" />
            <div className="flex justify-end">
                <Skeleton className="h-9 w-80 max-w-full" />
            </div>
            <Skeleton className="h-96 w-full rounded-card" />
        </div>
    );
}
