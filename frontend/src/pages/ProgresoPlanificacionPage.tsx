import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { BackButton } from '../components/ui/BackButton';
import { Skeleton } from '../components/ui/Skeleton';
import { Alert } from '../components/ui/Alert';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import { PlanEstudiosTree } from '../components/carrera/PlanEstudiosTree';
import { PlanEstudiosTabla } from '../components/carrera/PlanEstudiosTabla';
import { MateriaDetailModal } from '../components/carrera/MateriaDetailModal';
import { MapaCorrelativas } from '../components/correlativas/MapaCorrelativas';
import { useProgresoPlanificacion } from '../hooks/useProgresoPlanificacion';
import { useLocalStorage } from '../hooks/useLocalStorage';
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

export function ProgresoPlanificacionPage() {
    const { id } = useParams<{ id: string }>();
    const periodoId =
        id && !Number.isNaN(Number(id)) ? Number(id) : null;
    const [searchParams, setSearchParams] = useSearchParams();

    const { data, isLoading, error, refetch } =
        useProgresoPlanificacion(periodoId);

    const [vistaGuardada, setVistaGuardada] = useLocalStorage<
        'arbol' | 'tabla' | 'correlativas'
    >('planificacion-progreso-vista', 'correlativas');
    const vistaParam = searchParams.get('vista');
    const vista: 'arbol' | 'tabla' | 'correlativas' =
        vistaParam === 'arbol' || vistaParam === 'tabla' || vistaParam === 'correlativas'
            ? vistaParam
            : vistaGuardada;
    const setVista = (nueva: 'arbol' | 'tabla' | 'correlativas') => {
        setVistaGuardada(nueva);
        const next = new URLSearchParams(searchParams);
        if (nueva === 'correlativas') next.delete('vista');
        else next.set('vista', nueva);
        setSearchParams(next, { replace: true });
    };
    const [materiaSeleccionada, setMateriaSeleccionada] =
        useState<MateriaPlanEstudios | null>(null);
    const [expandirSignal, setExpandirSignal] = useState(0);
    const [contraerSignal, setContraerSignal] = useState(0);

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
            <EmptyState
                iconName="calendar"
                title="Planificación no encontrada"
                description="La planificación que buscás no existe o fue eliminada."
                action={
                    <Link to="/planificaciones" className="btn-primary">
                        Ver planificaciones
                    </Link>
                }
            />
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
                <EmptyState
                    iconName="calendar"
                    title="Planificación sin trayectoria"
                    description="El progreso del plan solo está disponible para planificaciones que pertenecen a una trayectoria."
                    action={
                        <Link
                            to={`/planificacion/${periodoId}`}
                            className="btn-primary"
                        >
                            Volver a la planificación
                        </Link>
                    }
                />
            );
        }

        if (status === 404) {
            return (
                <EmptyState
                    iconName="calendar"
                    title="Planificación no encontrada"
                    description="La planificación que buscás no existe o fue eliminada."
                    action={
                        <Link to="/planificaciones" className="btn-primary">
                            Ver planificaciones
                        </Link>
                    }
                />
            );
        }

        return <QueryError error={error} onRetry={() => refetch()} />;
    }

    if (!data || !planEstudios) {
        return <QueryError error={new Error('No se pudo cargar el progreso del plan')} onRetry={() => refetch()} />;
    }

    const { planificacion, camino, resumen } = data;

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                    <BackButton
                        to={`/planificacion/${periodoId}`}
                        label="Volver a la planificación"
                        className="mt-0.5"
                    />
                    <div>
                        <div className="flex flex-wrap items-center gap-2 text-sm text-text-muted mb-1">
                            <Link
                                to="/trayectorias"
                                className="rounded hover:text-accent-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                            >
                                Trayectorias
                            </Link>
                            <span aria-hidden="true">/</span>
                            <Link
                                to={`/trayectoria/${planificacion.trayectoria.trayectoriaId}`}
                                className="rounded hover:text-accent-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                            >
                                {planificacion.trayectoria.nombre}
                            </Link>
                            <span aria-hidden="true">/</span>
                            <span>{planificacion.etiqueta}</span>
                            <span aria-hidden="true">/</span>
                            <span className="text-text-default">Progreso</span>
                        </div>
                        <h1 className="text-2xl font-bold text-text-default">
                            Progreso del plan
                        </h1>
                        <p className="text-sm text-text-muted mt-1">
                            Al finalizar {planificacion.etiqueta} -{' '}
                            {planificacion.nombre}
                        </p>
                    </div>
                </div>
                <span className="badge badge-info self-start">
                    Simulación de trayectoria
                </span>
            </div>

            <Alert variant="info">
                <strong>Simulación de trayectoria.</strong> Esta vista no
                modifica tu progreso real ni guarda cambios.
            </Alert>

            <Card>
                <div className="space-y-5">
                    <div>
                        <h2 className="text-sm font-semibold text-text-default mb-2">
                            Camino de planificaciones
                        </h2>
                        <div className="flex flex-wrap items-center gap-2">
                            {camino.map((periodo, indice) => (
                                <div
                                    key={periodo.periodoId}
                                    className="flex items-center gap-2"
                                >
                                    {indice > 0 && (
                                        <span className="text-text-muted">→</span>
                                    )}
                                    <span
                                        className={
                                            periodo.esActual
                                                ? 'badge badge-info'
                                                : 'badge badge-gray'
                                        }
                                        title={periodo.nombre}
                                    >
                                        {periodo.etiqueta}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <div className="rounded-md border border-hairline bg-bg-surface-secondary/60 p-3">
                            <p className="font-mono text-xl font-semibold text-status-success">
                                {resumen.completadas}
                            </p>
                            <p className="text-xs text-text-muted">
                                Completadas
                            </p>
                        </div>
                        <div className="rounded-md border border-hairline bg-bg-surface-secondary/60 p-3">
                            <p className="font-mono text-xl font-semibold text-status-celeste">
                                {resumen.completadasEnPeriodo}
                            </p>
                            <p className="text-xs text-text-muted">
                                Completadas en trayectoria
                            </p>
                        </div>
                        <div className="rounded-md border border-hairline bg-bg-surface-secondary/60 p-3">
                            <p className="font-mono text-xl font-semibold text-status-warning">
                                {resumen.enProceso}
                            </p>
                            <p className="text-xs text-text-muted">
                                En proceso
                            </p>
                        </div>
                        <div className="rounded-md border border-hairline bg-bg-surface-secondary/60 p-3">
                            <p className="font-mono text-xl font-semibold text-status-danger">
                                {resumen.pendientes}
                            </p>
                            <p className="text-xs text-text-muted">
                                Pendientes
                            </p>
                        </div>
                    </div>
                </div>
            </Card>

            {planEstudios.materias.length > 0 && (
                <div className="flex justify-end">
                    <SegmentedControl
                        ariaLabel="Vista del progreso simulado del plan"
                        value={vista}
                        onChange={setVista}
                        options={[
                            { value: 'arbol', label: 'Vista árbol' },
                            { value: 'tabla', label: 'Vista tabla' },
                            { value: 'correlativas', label: 'Vista correlativas' },
                        ]}
                    />
                </div>
            )}

            <Card className="relative overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-hairline">
                    <div className="flex items-center gap-3">
                        <h3 className="text-sm font-semibold text-text-default">
                            Plan de estudios
                        </h3>
                        <span className="badge badge-info">
                            {resumen.totalMaterias} materias
                        </span>
                    </div>
                    {vista === 'arbol' && planEstudios.anios.length > 0 && (
                        <div className="flex gap-2">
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

                {planEstudios.anios.length === 0 ? (
                    <div className="text-center py-12 text-text-muted">
                        <p className="text-sm mb-2">
                            Esta carrera no tiene plan de estudios cargado
                        </p>
                        <p className="text-sm">
                            Contactá a un administrador para configurar el plan
                            de estudios.
                        </p>
                    </div>
                ) : vista === 'arbol' ? (
                    <PlanEstudiosTree
                        planEstudios={planEstudios}
                        onMateriaClick={(materia) =>
                            setMateriaSeleccionada(materia)
                        }
                        expandirSignal={expandirSignal}
                        contraerSignal={contraerSignal}
                    />
                ) : vista === 'tabla' ? (
                    <PlanEstudiosTabla
                        planEstudios={planEstudios}
                        onMateriaClick={(materia) =>
                            setMateriaSeleccionada(materia)
                        }
                    />
                ) : (
                    <MapaCorrelativas
                        materias={planEstudios.materias}
                        onMateriaClick={(materia) =>
                            setMateriaSeleccionada(materia)
                        }
                    />
                )}
            </Card>

            <MateriaDetailModal
                isOpen={!!materiaSeleccionada}
                onClose={() => setMateriaSeleccionada(null)}
                materia={materiaSeleccionada}
                mostrarNota={false}
                mostrarTipoAprobacion={false}
            />
        </div>
    );
}

export default ProgresoPlanificacionPage;

function ProgresoPlanificacionSkeleton() {
    return (
        <div className="space-y-6">
            <div className="flex items-start gap-4">
                <Skeleton className="h-8 w-20" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-64" />
                    <Skeleton className="h-8 w-56" />
                    <Skeleton className="h-4 w-48" />
                </div>
            </div>
            <Skeleton className="h-16 w-full rounded-md" />
            <Card>
                <div className="space-y-4">
                    <Skeleton className="h-4 w-48" />
                    <div className="flex gap-2">
                        <Skeleton className="h-6 w-20" />
                        <Skeleton className="h-6 w-20" />
                        <Skeleton className="h-6 w-20" />
                    </div>
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {[...Array(4)].map((_, i) => (
                            <Skeleton key={i} className="h-20 w-full" />
                        ))}
                    </div>
                </div>
            </Card>
            <div className="flex justify-end">
                <Skeleton className="h-9 w-80" />
            </div>
            <Card>
                <Skeleton className="h-96 w-full" />
            </Card>
        </div>
    );
}
