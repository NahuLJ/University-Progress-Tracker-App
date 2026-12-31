import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '../components/ui/Card';
import { Icon } from '../components/ui/Icon';
import { Metric } from '../components/ui/Metric';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Accordion } from '../components/ui/Accordion';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PageHeader } from '../components/layout/PageHeader';
import { ButtonLink } from '../components/ui/ButtonLink';
import { EmptyState } from '../components/common/EmptyState';
import { QueryError } from '../components/common/QueryError';
import {
    MateriasPorEstadoChart,
    NotasDistribucionChart,
    ProgresoPorAnioChart,
    EstadisticasSkeleton,
} from '../components/dashboard/Charts';
import { CarrerasResumenList } from '../components/dashboard/CarrerasResumenList';
import { useEstadisticas } from '../hooks/useEstadisticas';
import { useCarrerasResumen } from '../hooks/useCarrerasResumen';
import { usePlanEstudios } from '../hooks/usePlanEstudios';
import { useCarreraStore } from '../store/carrera.store';
import { formatearPromedio } from '../utils/formato';
import { cn } from '../utils/cn';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';

const METRICA_CLASES = [
    'pb-4 pr-4 sm:pb-0',
    'border-l border-hairline pb-4 pl-4 sm:pb-0 sm:pr-4',
    'border-t border-hairline pr-4 pt-4 sm:border-l sm:border-t-0 sm:pt-0 sm:pl-4',
    'border-l border-t border-hairline pl-4 pt-4 sm:border-t-0 sm:pt-0',
];

export function DashboardPage() {
    const usuarioCarreraId = useCarreraStore((s) => s.usuarioCarreraId);
    const setUsuarioCarreraId = useCarreraStore((s) => s.setUsuarioCarreraId);
    const {
        usuario,
        carreras,
        resumen,
        distribucion,
        notasDistribucion,
        progresoPorAnio,
        creditosProgreso,
        isLoading,
        error,
    } = useEstadisticas();
    const { data: resumenCarreras } = useCarrerasResumen();
    const queryClient = useQueryClient();
    const [analisisAbierto, setAnalisisAbierto] = useState(false);
    const [anioAbierto, setAnioAbierto] = useState(false);

    const carreraActiva = carreras?.find((c) => c.usuarioCarreraId === usuarioCarreraId);
    const usuarioId = usuario?.id ?? usuario?.usuarioId;
    const { data: planEstudios } = usePlanEstudios(
        carreraActiva?.carrera?.carreraId,
        usuarioId,
    );

    const materiasDisponibles = useMemo(() => {
        if (!planEstudios) return [];
        return planEstudios.materias
            .filter(
                (materia) =>
                    materia.estadoUsuario !== 'Completada' &&
                    materia.correlativas.every(
                        (correlativa) => correlativa.estadoUsuario === 'Completada',
                    ),
            )
            .sort(
                (a, b) =>
                    a.anio - b.anio ||
                    a.cuatrimestre - b.cuatrimestre ||
                    a.orden - b.orden,
            );
    }, [planEstudios]);

    const anioAproximado = useMemo(() => {
        if (!progresoPorAnio || progresoPorAnio.length === 0) return null;
        const enCurso = progresoPorAnio.find((a) => a.enProceso > 0);
        if (enCurso) return enCurso.anio;
        const conPendientes = progresoPorAnio.find((a) => a.pendientes > 0);
        if (conPendientes) return conPendientes.anio;
        return progresoPorAnio[progresoPorAnio.length - 1]?.anio ?? null;
    }, [progresoPorAnio]);

    if (isLoading) return <EstadisticasSkeleton />;

    if (error) {
        return (
            <PageReveal className="space-y-6">
                <QueryError
                    error={error}
                    onRetry={() => queryClient.invalidateQueries({ queryKey: ['estadisticas'] })}
                />
            </PageReveal>
        );
    }

    if (carreras?.length === 0) {
        return (
            <PageReveal className="space-y-6">
                <PageHeader
                    title="Tu próximo paso"
                    description="Un resumen de tu avance académico y lo que podés hacer ahora."
                />
                <EmptyState
                    iconName="books"
                    title="No tenés carreras registradas"
                    description="Inscribite a una carrera para comenzar a seguir tu progreso."
                    action={
                        <ButtonLink to="/carreras" size="sm">
                            <Icon name="school" className="h-4 w-4" />
                            Ver carreras
                        </ButtonLink>
                    }
                />
            </PageReveal>
        );
    }

    const totalMaterias = resumen?.totalMaterias ?? 0;
    const aprobadas = resumen?.materiasCompletadas ?? 0;
    const restantes = Math.max(totalMaterias - aprobadas, 0);
    const progreso = resumen?.progresoPorcentaje ?? 0;
    const disponibles = planEstudios
        ? materiasDisponibles.length
        : (resumen?.materiasDisponibles ?? 0);
    const creditosMateriasObtenidos = resumen?.creditosObtenidos ?? 0;
    const creditosMateriasTotales = resumen?.creditosTotales ?? 0;
    const creditosMateriasRestantes = Math.max(
        creditosMateriasTotales - creditosMateriasObtenidos,
        0,
    );
    const porcentajeCreditosMaterias =
        creditosMateriasTotales > 0
            ? Math.min(
                  Math.round((creditosMateriasObtenidos / creditosMateriasTotales) * 100),
                  100,
              )
            : 0;

    const meta = (
        <>
            {carreraActiva?.carrera?.nombre && (
                <span className="inline-flex items-center gap-1.5 text-sm text-text-subtle">
                    <Icon name="school" className="h-4 w-4 text-text-muted" />
                    {carreraActiva.carrera.nombre}
                </span>
            )}
            {anioAproximado != null && (
                <span className="badge badge-neutral">{anioAproximado}.º año</span>
            )}
        </>
    );

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title="Tu próximo paso"
                description="Un resumen de tu avance académico y lo que podés hacer ahora."
                meta={meta}
                actions={
                    <ButtonLink to="/progreso" className="w-full sm:w-auto">
                        <Icon name="edit" className="h-4 w-4" />
                        Registrar avance
                    </ButtonLink>
                }
            />

            <RevealSection className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <Card padding="lg" className="lg:col-span-2">
                    <div className="flex h-full flex-col justify-between gap-5">
                        <div>
                            <p className="label">Próximo paso</p>
                            <h2 className="type-section-title mt-1.5">Podés cursar ahora</h2>
                            {disponibles > 0 ? (
                                <>
                                    <p className="mt-3 font-mono text-4xl font-semibold leading-none text-text-default tabular-nums">
                                        {disponibles}
                                    </p>
                                    <p className="type-body mt-2 max-w-prose text-text-subtle">
                                        {disponibles === 1
                                            ? 'materia habilitada según las correlativas que ya aprobaste.'
                                            : 'materias habilitadas según las correlativas que ya aprobaste.'}
                                    </p>
                                    {materiasDisponibles.length > 0 && (
                                        <ul className="mt-4 space-y-2">
                                            {materiasDisponibles.map((materia) => (
                                                <li
                                                    key={materia.materiaId}
                                                    className="flex flex-wrap items-center gap-2 rounded-md border border-hairline bg-bg-surface-secondary/40 px-3 py-2"
                                                >
                                                    <span className="codigo-chip">
                                                        {materia.codigo}
                                                    </span>
                                                    <span
                                                        className="min-w-0 flex-1 truncate text-sm text-text-default"
                                                        title={materia.nombre}
                                                    >
                                                        {materia.nombre}
                                                    </span>
                                                    <StatusBadge
                                                        estado={materia.estadoUsuario ?? 'Pendiente'}
                                                        className="shrink-0"
                                                    />
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </>
                            ) : (
                                <p className="type-body mt-2 max-w-prose text-text-subtle">
                                    No hay materias habilitadas para cursar en este momento. Revisá
                                    tus correlativas o planificá el próximo cuatrimestre.
                                </p>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <ButtonLink to="/planificaciones" variant="ghost" size="sm">
                                <Icon name="calendar" className="h-4 w-4" />
                                Planificar cuatrimestre
                            </ButtonLink>
                        </div>
                    </div>
                </Card>

                <div className="flex flex-col gap-5">
                    <Card padding="lg" className="flex-1">
                        <div className="flex h-full flex-col">
                            <p className="label">Créditos de materias</p>
                            {creditosMateriasTotales > 0 ? (
                                <>
                                    <p className="mt-1.5 font-mono text-4xl font-semibold leading-none text-text-default tabular-nums">
                                        {creditosMateriasObtenidos}
                                        <span className="text-xl text-text-muted">
                                            /{creditosMateriasTotales}
                                        </span>
                                    </p>
                                    <ProgressBar
                                        className="mt-3"
                                        value={porcentajeCreditosMaterias}
                                        color={
                                            creditosMateriasRestantes === 0 ? 'success' : 'primary'
                                        }
                                        ariaLabel="Progreso de créditos de materias"
                                    />
                                    <p className="mt-2 text-sm text-text-muted">
                                        {creditosMateriasRestantes > 0
                                            ? `Faltan ${creditosMateriasRestantes} ${creditosMateriasRestantes === 1 ? 'crédito' : 'créditos'} de materias para completar el plan.`
                                            : 'Créditos de materias del plan completos.'}
                                    </p>
                                </>
                            ) : (
                                <p className="type-body mt-2 text-text-subtle">
                                    El plan no tiene créditos de materias cargados.
                                </p>
                            )}
                        </div>
                    </Card>

                    <Card padding="lg" className="flex-1">
                        <div className="flex h-full flex-col">
                            <p className="label">Créditos de actividades</p>
                            {creditosProgreso?.sistemaCreditos ? (
                                <>
                                    <p className="mt-1.5 font-mono text-4xl font-semibold leading-none text-text-default tabular-nums">
                                        {creditosProgreso.creditosObtenidos}
                                        <span className="text-xl text-text-muted">
                                            /{creditosProgreso.totalRequerido}
                                        </span>
                                    </p>
                                    <ProgressBar
                                        className="mt-3"
                                        value={creditosProgreso.progresoPorcentaje}
                                        color={creditosProgreso.completado ? 'success' : 'primary'}
                                        ariaLabel="Progreso de créditos de actividades"
                                    />
                                    <p className="mt-2 text-sm text-text-muted">
                                        {creditosProgreso.completado
                                            ? 'Sistema de créditos de actividades completo.'
                                            : `Faltan ${creditosProgreso.creditosFaltantes} ${
                                                  creditosProgreso.creditosFaltantes === 1
                                                      ? 'crédito'
                                                      : 'créditos'
                                              } de actividades para completar el sistema.`}
                                    </p>
                                    <ButtonLink
                                        to="/creditos"
                                        variant="ghost"
                                        size="sm"
                                        className="mt-4 w-fit"
                                    >
                                        <Icon name="check" className="h-4 w-4" />
                                        Ver créditos por actividades
                                    </ButtonLink>
                                </>
                            ) : creditosProgreso && !creditosProgreso.sistemaCreditos ? (
                                <p className="type-body mt-2 text-text-subtle">
                                    Esta carrera no exige créditos por actividades.
                                </p>
                            ) : (
                                <p className="type-body mt-2 text-text-subtle">
                                    Cargando créditos de actividades…
                                </p>
                            )}
                        </div>
                    </Card>
                </div>
            </RevealSection>

            <RevealSection>
                <section
                    aria-label="Avance del plan"
                    className="rounded-card border border-hairline bg-bg-surface px-4 py-4 sm:px-5"
                >
                    <dl className="grid grid-cols-2 sm:grid-cols-4">
                        {[
                            {
                                label: 'Promedio general',
                                value:
                                    resumen?.promedioGeneral != null
                                        ? formatearPromedio(resumen.promedioGeneral)
                                        : '—',
                            },
                            {
                                label: 'Materias aprobadas',
                                value: `${aprobadas}/${totalMaterias}`,
                            },
                            { label: 'Avance', value: `${Math.round(progreso)}%` },
                            { label: 'Materias restantes', value: `${restantes}` },
                        ].map((metrica, index) => (
                            <div
                                key={metrica.label}
                                className={cn('min-w-0', METRICA_CLASES[index])}
                            >
                                <Metric label={metrica.label} value={metrica.value} />
                            </div>
                        ))}
                    </dl>
                </section>
            </RevealSection>

            <RevealSection>
                <Accordion
                    title="Avance por año"
                    open={anioAbierto}
                    onOpenChange={setAnioAbierto}
                >
                    {anioAbierto && (
                        <div>
                            <p className="mb-4 max-w-prose text-sm text-text-muted">
                                Materias del plan por año y estado.
                            </p>
                            <ProgresoPorAnioChart
                                key={`anio-${usuarioCarreraId ?? 'none'}`}
                                data={progresoPorAnio ?? []}
                                animacionKey={usuarioCarreraId ?? 'none'}
                                embedded
                            />
                        </div>
                    )}
                </Accordion>
            </RevealSection>

            <RevealSection>
                <Accordion
                    title="Análisis"
                    open={analisisAbierto}
                    onOpenChange={setAnalisisAbierto}
                >
                    {analisisAbierto && (
                        <>
                            <p className="mb-4 max-w-prose text-sm text-text-muted">
                                Distribución de tus materias por estado y por rango de notas.
                            </p>
                            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                                <MateriasPorEstadoChart
                                    key={`estado-${usuarioCarreraId ?? 'none'}`}
                                    data={distribucion ?? []}
                                    animacionKey={usuarioCarreraId ?? 'none'}
                                />
                                <NotasDistribucionChart
                                    key={`notas-${usuarioCarreraId ?? 'none'}`}
                                    data={notasDistribucion}
                                    animacionKey={usuarioCarreraId ?? 'none'}
                                />
                            </div>
                        </>
                    )}
                </Accordion>
            </RevealSection>

            {carreras && carreras.length > 1 && resumenCarreras && resumenCarreras.length > 0 && (
                <RevealSection>
                    <section className="space-y-3">
                        <h2 className="type-section-title">Mis carreras</h2>
                        <CarrerasResumenList
                            carreras={resumenCarreras}
                            usuarioCarreraIdActivo={usuarioCarreraId}
                            onSeleccionar={setUsuarioCarreraId}
                        />
                    </section>
                </RevealSection>
            )}
        </PageReveal>
    );
}

export default DashboardPage;
