import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { carrerasService } from '../../services/carreras.service';
import { useAuthStore } from '../../store/auth.store';
import { useCarrerasResumen } from '../../hooks/useCarrerasResumen';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Card } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import { Accordion } from '../ui/Accordion';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { QueryError } from '../common/QueryError';
import { EmptyState } from '../common/EmptyState';
import { CarreraCard } from './CarreraCard';
import { PageHeader } from '../layout/PageHeader';
import { PageReveal } from '../motion/PageReveal';
import { RevealSection } from '../motion/RevealSection';
import { ViewTransition } from '../motion/ViewTransition';
import { FilterReveal } from '../motion/FilterReveal';
import type { Carrera, UsuarioCarrera } from '../../types/carrera.types';

type TabCarreras = 'mis-carreras' | 'explorar';

type CarreraConProgreso = Carrera & {
    materiasAprobadas?: number;
    materiasTotales?: number;
};

function coincideBusqueda(
    carrera: { nombre: string; codigo?: string | null },
    termino: string,
): boolean {
    return (
        carrera.nombre.toLowerCase().includes(termino) ||
        (typeof carrera.codigo === 'string' && carrera.codigo.toLowerCase().includes(termino))
    );
}

export function CarrerasPage() {
    const usuario = useAuthStore((s) => s.usuario);
    const usuarioId = usuario?.id ?? usuario?.usuarioId;
    const queryClient = useQueryClient();

    const [tab, setTab] = useState<TabCarreras>('mis-carreras');

    // Estado local para búsqueda en modo Explorar
    const [search, setSearch] = useState('');

    const activas = useInfiniteQuery({
        queryKey: ['carreras', 'activas', usuarioId],
        queryFn: ({ pageParam }) => carrerasService.obtenerCarrerasActivasDelUsuarioPaginado(usuarioId!, pageParam),
        initialPageParam: 1,
        getNextPageParam: (lastPage) => {
            if (lastPage.page < lastPage.totalPages) {
                return lastPage.page + 1;
            }
            return undefined;
        },
        enabled: !!usuarioId,
    });

    const inactivas = useInfiniteQuery({
        queryKey: ['carreras', 'inactivas', usuarioId],
        queryFn: ({ pageParam }) => carrerasService.obtenerCarrerasInactivasDelUsuarioPaginado(usuarioId!, pageParam),
        initialPageParam: 1,
        getNextPageParam: (lastPage) => {
            if (lastPage.page < lastPage.totalPages) {
                return lastPage.page + 1;
            }
            return undefined;
        },
        enabled: !!usuarioId,
    });

    const disponibles = useInfiniteQuery({
        queryKey: ['carreras', 'disponibles', usuarioId],
        queryFn: ({ pageParam }) => carrerasService.obtenerCarrerasDisponiblesParaUsuario(usuarioId!, pageParam),
        initialPageParam: 1,
        getNextPageParam: (lastPage) => {
            if (lastPage.page < lastPage.totalPages) {
                return lastPage.page + 1;
            }
            return undefined;
        },
        enabled: !!usuarioId,
    });

    const resumenCarreras = useCarrerasResumen();

    const isLoading =
        activas.isLoading ||
        inactivas.isLoading ||
        disponibles.isLoading ||
        resumenCarreras.isLoading;
    const error =
        activas.error ?? inactivas.error ?? disponibles.error ?? resumenCarreras.error;

    if (isLoading) return <CarrerasSkeleton />;

    if (error) {
        return (
            <PageReveal className="space-y-6">
                <QueryError
                    error={error}
                    onRetry={() => {
                        queryClient.invalidateQueries({ queryKey: ['carreras', 'activas', usuarioId] });
                        queryClient.invalidateQueries({ queryKey: ['carreras', 'inactivas', usuarioId] });
                        queryClient.invalidateQueries({ queryKey: ['carreras', 'disponibles', usuarioId] });
                        queryClient.invalidateQueries({
                            queryKey: ['estadisticas', 'carreras-resumen', usuarioId],
                        });
                    }}
                />
            </PageReveal>
        );
    }

    const activasDelUsuario = activas.data?.pages.flatMap((p) => p.data) ?? [];
    const inactivasDelUsuario = inactivas.data?.pages.flatMap((p) => p.data) ?? [];
    const totalActivas = activas.data?.pages[0]?.total ?? 0;
    const totalInactivas = inactivas.data?.pages[0]?.total ?? 0;

    const restantes = disponibles.data?.pages.flatMap((p) => p.data) ?? [];
    const totalDisponibles = disponibles.data?.pages[0]?.total ?? 0;

    const progresoPorInscripcion = new Map(
        (resumenCarreras.data ?? []).map((resumen) => [resumen.usuarioCarreraId, resumen] as const),
    );

    const terminoBusqueda = search.trim().toLowerCase();
    const filtradas = terminoBusqueda
        ? restantes.filter((carrera) => coincideBusqueda(carrera, terminoBusqueda))
        : restantes;

    const progresoDe = (insc: UsuarioCarrera) => {
        const resumen = progresoPorInscripcion.get(insc.usuarioCarreraId);
        const carreraConProgreso = insc.carrera as CarreraConProgreso;
        return {
            materiasAprobadas: resumen?.materiasCompletadas ?? carreraConProgreso.materiasAprobadas,
            materiasTotales: resumen?.materiasTotales ?? carreraConProgreso.materiasTotales,
        };
    };

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title="Carreras"
                description="Gestioná tus inscripciones y explorá el catálogo."
            />

            <RevealSection>
                <SegmentedControl
                    value={tab}
                    onChange={setTab}
                    options={[
                        { value: 'mis-carreras', label: 'Mis carreras' },
                        { value: 'explorar', label: 'Explorar' },
                    ]}
                    ariaLabel="Vista de carreras"
                />
            </RevealSection>

            <RevealSection>
                <ViewTransition viewKey={tab} order={['mis-carreras', 'explorar']} className="min-w-0">
            {tab === 'mis-carreras' && (
                    <section className="space-y-6">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-text-default">
                        Mis carreras
                        <span className="badge badge-info">{totalActivas + totalInactivas}</span>
                    </h2>

                    {activasDelUsuario.length === 0 && inactivasDelUsuario.length === 0 ? (
                        <EmptyState
                            iconName="graduation"
                            title="Todavía no estás inscripto en ninguna carrera"
                            description="Explorá las carreras disponibles y elegí una para empezar a seguir tu progreso."
                            action={
                                <Button onClick={() => setTab('explorar')} size="md">
                                    <Icon name="school" className="h-4 w-4" />
                                    Explorá carreras disponibles
                                </Button>
                            }
                        />
                    ) : (
                        <div className="space-y-6">
                            {activasDelUsuario.length > 0 ? (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                        <h3 className="label">Activas</h3>
                                        <span className="badge badge-info">{totalActivas}</span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                                        {activasDelUsuario.map((insc) => {
                                            const progreso = progresoDe(insc);
                                            return (
                                                <CarreraCard
                                                    key={insc.usuarioCarreraId}
                                                    carrera={insc.carrera}
                                                    variant="activa"
                                                    usuarioCarreraId={insc.usuarioCarreraId}
                                                    fechaInicio={insc.fechaInicio}
                                                    materiasAprobadas={progreso.materiasAprobadas}
                                                    materiasTotales={progreso.materiasTotales}
                                                />
                                            );
                                        })}
                                    </div>
                                    {activas.hasNextPage && (
                                        <div className="flex justify-center">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => activas.fetchNextPage()}
                                                loading={activas.isFetchingNextPage}
                                            >
                                                Ver más
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <EmptyState
                                    variant="compact"
                                    iconName="graduation"
                                    title="No tenés carreras activas"
                                    description="Explorá nuevas carreras o reactivá una desinscripta desde su detalle."
                                    action={
                                        <Button
                                            onClick={() => setTab('explorar')}
                                            variant="outline"
                                            size="sm"
                                        >
                                            Explorar carreras
                                        </Button>
                                    }
                                />
                            )}

                            {inactivasDelUsuario.length > 0 && (
                                <Accordion title={`Desinscriptas (${totalInactivas})`}>
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                            {inactivasDelUsuario.map((insc) => (
                                                <CarreraCard
                                                    key={insc.usuarioCarreraId}
                                                    carrera={insc.carrera}
                                                    variant="inactiva"
                                                    fechaInicio={insc.fechaInicio}
                                                />
                                            ))}
                                        </div>
                                        {inactivas.hasNextPage && (
                                            <div className="flex justify-center">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => inactivas.fetchNextPage()}
                                                    loading={inactivas.isFetchingNextPage}
                                                >
                                                    Ver más
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </Accordion>
                            )}
                        </div>
                    )}
                    </section>
            )}

            {tab === 'explorar' && (
                    <section className="space-y-6">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-text-default">
                        Carreras disponibles
                        <span className="badge badge-info">{totalDisponibles}</span>
                    </h2>

                    <div className="space-y-1.5">
                        <div className="relative">
                            <Icon
                                name="search"
                                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                            />
                            <input
                                type="search"
                                aria-label="Buscar carreras por nombre o código"
                                aria-describedby="busqueda-carreras-alcance"
                                name="buscar-carreras"
                                autoComplete="off"
                                spellCheck={false}
                                placeholder="Buscar carreras por nombre o código…"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="input pl-10"
                            />
                        </div>
                        <p id="busqueda-carreras-alcance" className="text-xs text-text-muted">
                            Buscás en las carreras disponibles cargadas.
                        </p>
                    </div>

                    <FilterReveal triggerKey={terminoBusqueda}>
                    {filtradas.length === 0 && !disponibles.isFetching ? (
                        terminoBusqueda ? (
                            <EmptyState
                                iconName="search"
                                title="Sin resultados"
                                description={`No hay carreras disponibles que coincidan con «${search.trim()}».`}
                                action={
                                    <Button variant="outline" onClick={() => setSearch('')}>
                                        Limpiar búsqueda
                                    </Button>
                                }
                            />
                        ) : (
                            <EmptyState
                                iconName="school"
                                title="No hay carreras para explorar"
                                description="Cuando haya nuevas carreras disponibles van a aparecer acá."
                            />
                        )
                    ) : (
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {filtradas.map((carrera) => (
                                <CarreraCard
                                    key={carrera.carreraId}
                                    carrera={carrera}
                                    variant="explorar"
                                />
                            ))}
                        </div>
                    )}
                    </FilterReveal>

                    {disponibles.hasNextPage && (
                        <div className="flex justify-center">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => disponibles.fetchNextPage()}
                                loading={disponibles.isFetchingNextPage}
                            >
                                Ver más
                            </Button>
                        </div>
                    )}
                    </section>
            )}
                </ViewTransition>
            </RevealSection>
        </PageReveal>
    );
}

function CarrerasSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="space-y-2">
                <Skeleton className="h-8 w-56 max-w-full" />
                <Skeleton className="h-4 w-80 max-w-full" />
            </div>

            <Skeleton className="h-11 w-64 max-w-full rounded-control" />

            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <Skeleton className="h-5 w-28" />
                    <Skeleton className="h-5 w-8" />
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {[0, 1, 2].map((i) => (
                        <Card key={i} className="h-full">
                            <div className="flex h-full flex-col gap-3">
                                <div className="flex items-start justify-between gap-3">
                                    <Skeleton className="h-5 w-40 max-w-[60%]" />
                                    <Skeleton className="h-5 w-16" />
                                </div>
                                <div className="space-y-1.5">
                                    <Skeleton className="h-3.5 w-full" />
                                    <Skeleton className="h-3.5 w-2/3" />
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <Skeleton className="h-3 w-24" />
                                    <Skeleton className="h-3 w-20" />
                                </div>
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <Skeleton className="h-3 w-24" />
                                        <Skeleton className="h-3 w-10" />
                                    </div>
                                    <Skeleton className="h-1.5 w-full rounded-full" />
                                </div>
                                <div className="mt-auto flex flex-col gap-2 border-t border-hairline pt-3 sm:flex-row sm:items-center sm:justify-end">
                                    <Skeleton className="h-11 w-full rounded-control sm:h-9 sm:w-32" />
                                    <Skeleton className="h-11 w-full rounded-control sm:h-9 sm:w-24" />
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}
