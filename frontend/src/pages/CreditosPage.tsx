import { Skeleton } from '../components/ui/Skeleton';
import { PageHeader } from '../components/layout/PageHeader';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';
import { EmptyState } from '../components/common/EmptyState';
import { ButtonLink } from '../components/ui/ButtonLink';
import { QueryError } from '../components/common/QueryError';
import { CategoriaCreditosCard } from '../components/creditos/CategoriaCreditosCard';
import { CreditosResumenCard } from '../components/creditos/CreditosResumenCard';
import { useCarreraActiva } from '../hooks/useCarreras';
import { useCreditos } from '../hooks/useCreditos';

const TITULO = 'Créditos por actividades';
const DESCRIPCION = 'Progreso del sistema de créditos de tu carrera activa.';

export function CreditosPage() {
    const {
        usuarioCarreraId,
        isLoading: cargandoCarrera,
        carreraActiva,
    } = useCarreraActiva();
    const { progreso, marcarCompletada, desmarcar } = useCreditos(usuarioCarreraId);

    if (cargandoCarrera || progreso.isLoading) {
        return <CreditosSkeleton />;
    }

    if (progreso.isError) {
        return (
            <PageReveal className="space-y-6">
                <PageHeader title={TITULO} description={DESCRIPCION} />
                <QueryError error={progreso.error} onRetry={() => progreso.refetch()} />
            </PageReveal>
        );
    }

    if (!usuarioCarreraId) {
        return (
            <PageReveal className="space-y-6">
                <PageHeader title={TITULO} description={DESCRIPCION} />
                <EmptyState
                    iconName="books"
                    title="Sin carrera activa"
                    description="Inscribite a una carrera para seguir tu progreso de créditos."
                    action={
                        <ButtonLink to="/carreras" size="sm">
                            Ver carreras
                        </ButtonLink>
                    }
                />
            </PageReveal>
        );
    }

    if (!progreso.data?.sistemaCreditos) {
        return (
            <PageReveal className="space-y-6">
                <PageHeader
                    title={TITULO}
                    description={DESCRIPCION}
                    meta={
                        carreraActiva?.carrera?.nombre && (
                            <span className="text-sm text-text-subtle">
                                {carreraActiva.carrera.nombre}
                            </span>
                        )
                    }
                />
                <EmptyState
                    iconName="circle"
                    title="Esta carrera no tiene sistema de créditos"
                    description="La carrera activa no exige créditos por actividades."
                />
            </PageReveal>
        );
    }

    const data = progreso.data;

    const categoriasConActividades = data.categorias.map((categoria) => ({
        categoria,
        actividades: data.actividades.filter(
            (actividad) => actividad.categoriaCreditoId === categoria.categoriaCreditoId,
        ),
    }));

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title={TITULO}
                description={DESCRIPCION}
                meta={
                    carreraActiva?.carrera?.nombre && (
                        <span className="text-sm text-text-subtle">
                            {carreraActiva.carrera.nombre}
                        </span>
                    )
                }
            />

            <RevealSection>
                <CreditosResumenCard data={data} />
            </RevealSection>

            {categoriasConActividades.length > 0 && (
                <RevealSection>
                    <section aria-label="Categorías de créditos" className="space-y-4">
                        {categoriasConActividades.map(({ categoria, actividades }) => (
                            <CategoriaCreditosCard
                                key={categoria.categoriaCreditoId}
                                categoria={categoria}
                                actividades={actividades}
                                marcarCompletada={marcarCompletada}
                                desmarcar={desmarcar}
                            />
                        ))}
                    </section>
                </RevealSection>
            )}
        </PageReveal>
    );
}

function CreditosSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="space-y-2">
                <Skeleton className="h-9 w-72 max-w-full" />
                <Skeleton className="h-4 w-full max-w-md" />
                <Skeleton className="h-4 w-44" />
            </div>

            <div className="rounded-card border border-hairline bg-bg-surface p-6">
                <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-8">
                    <div className="space-y-3">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-10 w-36" />
                        <Skeleton className="h-1.5 w-full" />
                        <Skeleton className="h-4 w-56 max-w-full" />
                    </div>
                    <div className="space-y-3">
                        <Skeleton className="h-3 w-40" />
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="flex items-center justify-between gap-4">
                                <Skeleton className="h-4 w-40 max-w-full" />
                                <Skeleton className="h-4 w-16 shrink-0" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-5">
                {[...Array(2)].map((_, i) => (
                    <div
                        key={i}
                        className="rounded-card border border-hairline bg-bg-surface p-5"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-40" />
                                <Skeleton className="h-3 w-48" />
                            </div>
                            <Skeleton className="h-5 w-16 rounded-full" />
                        </div>
                        <Skeleton className="mt-3 h-1.5 w-full" />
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

export default CreditosPage;
