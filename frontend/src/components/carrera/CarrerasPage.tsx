import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { carrerasService } from '../../services/carreras.service';
import { useAuthStore } from '../../store/auth.store';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Card } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import { QueryError } from '../common/QueryError';
import { CarreraCard } from './CarreraCard';
import { Icon } from '../ui/Icon';
import { useState } from 'react';
import { Button } from '../ui/Button';
import { PageHeader } from '../layout/PageHeader';

export function CarrerasPage() {
    const usuario = useAuthStore((s) => s.usuario);
    const usuarioId = usuario?.id ?? usuario?.usuarioId;
    const queryClient = useQueryClient();

    const [tab, setTab] = useState<'mis-carreras' | 'explorar'>('mis-carreras');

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

    const isLoading = activas.isLoading || inactivas.isLoading || disponibles.isLoading;
    const error = activas.error ?? inactivas.error ?? disponibles.error;

    if (isLoading) return <CarrerasSkeleton />;

    if (error) {
        return (
            <QueryError
                error={error}
                onRetry={() => queryClient.invalidateQueries({ queryKey: ['carreras', 'disponibles', usuarioId] })}
            />
        );
    }

    const activasList = activas.data?.pages.flatMap(p => p.data) ?? [];
    const totalActivas = activas.data?.pages[0]?.total ?? 0;
    const restantes = disponibles.data?.pages.flatMap(p => p.data) ?? [];
    const totalDisponibles = disponibles.data?.pages[0]?.total ?? 0;

    // Filtrar carreras disponibles en modo explorar
    const filtradas = totalDisponibles > 0
        ? restantes.filter((c: any) =>
            c.nombre.toLowerCase().includes(search.toLowerCase()) ||
            (c.codigo && c.codigo.toLowerCase().includes(search.toLowerCase()))
          )
        : [];

    // Para el modo "Mis carreras", filtrar de la lista completa
    const activasDelUsuario = activasList.filter((insc: any) => insc.activo !== false);
    const inactivasDelUsuario = activasList.filter((insc: any) => insc.activo === false);

    return (
        <div className="space-y-6">
            <PageHeader
                title="Carreras"
                description="Gestioná tus inscripciones y explorá el catálogo."
            />

            <SegmentedControl
                value={tab}
                onChange={setTab}
                options={[
                    { value: 'mis-carreras', label: 'Mis carreras' },
                    { value: 'explorar', label: 'Explorar' },
                ]}
                ariaLabel="Vista de carreras"
            />

            {tab === 'mis-carreras' && (
                <section>
                    <h2 className="text-sm font-semibold text-text-default mb-3 flex items-center gap-2">
                        Mis carreras
                        <span className="badge badge-info">{activasDelUsuario.length + inactivasDelUsuario.length}</span>
                    </h2>

                    <div className="space-y-6">
                        {activasDelUsuario.length > 0 && (
                            <div>
                                <div className="flex items-center gap-2 mb-3">
                                    <h3 className="label">Activas</h3>
                                    <span className="badge badge-info">{totalActivas}</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {activasDelUsuario.map((insc: any) => (
                                        <CarreraCard
                                            key={insc.usuarioCarreraId}
                                            carrera={insc.carrera}
                                            inscripto
                                            fechaInicio={insc.fechaInicio}
                                            mostrarProgreso
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {inactivasDelUsuario.length > 0 && (
                            <div>
                                <div className="flex items-center gap-2 mb-3">
                                    <h3 className="label">Desinscriptas</h3>
                                    <span className="badge badge-info">{inactivasDelUsuario.length}</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {inactivasDelUsuario.map((insc: any) => (
                                        <CarreraCard
                                            key={insc.usuarioCarreraId}
                                            carrera={insc.carrera}
                                            desinscripto
                                            fechaInicio={insc.fechaInicio}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {activasDelUsuario.length === 0 && inactivasDelUsuario.length === 0 && (
                            <Card>
                                <p className="text-text-muted text-center py-6">
                                    Aún no estás inscripto en ninguna carrera.
                                </p>
                            </Card>
                        )}
                    </div>
                </section>
            )}

            {tab === 'explorar' && (
                <section>
                    <h2 className="text-sm font-semibold text-text-default mb-3 flex items-center gap-2">
                        Carreras disponibles
                        <span className="badge badge-info">{totalDisponibles}</span>
                    </h2>

                    <div className="space-y-6">
                        {/* Campo de búsqueda solo en modo explorar */}
                        <div className="relative">
                            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                            <input
                                type="search"
                                aria-label="Buscar carreras por nombre o código"
                                name="buscar-carreras"
                                autoComplete="off"
                                spellCheck={false}
                                placeholder="Buscar carreras por nombre o código…"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="input pl-10"
                            />
                        </div>

                        {filtradas.length === 0 && !disponibles.isFetching ? (
                            <Card>
                                <p className="text-text-muted text-center py-6">
                                    No hay carreras disponibles que coincidan con tu búsqueda.
                                </p>
                            </Card>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {filtradas.map((carrera: any) => (
                                    <CarreraCard key={carrera.carreraId} carrera={carrera} />
                                ))}
                            </div>
                        )}

                        {disponibles.hasNextPage && (
                            <div className="flex justify-center">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => disponibles.fetchNextPage()}
                                    loading={disponibles.isFetchingNextPage}
                                >
                                    {disponibles.isFetchingNextPage ? (
                                        <>
                                            <Icon name="loading" className="w-4 h-4 animate-spin" />
                                            Cargando…
                                        </>
                                    ) : (
                                        'Ver más'
                                    )}
                                </Button>
                            </div>
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}

function CarrerasSkeleton() {
    return (
        <div className="space-y-10">
            <div>
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-80 mt-2" />
            </div>
            {[0, 1].map((s) => (
                <div key={s} className="space-y-3">
                    <Skeleton className="h-6 w-48" />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(3)].map((_, i) => (
                            <Card key={i}>
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Skeleton className="h-4 w-36" />
                                        <Skeleton className="h-3 w-48" />
                                    </div>
                                    <div className="space-y-2">
                                        {[...Array(2)].map((_, j) => (
                                            <div key={j} className="flex justify-between">
                                                <Skeleton className="h-3 w-24" />
                                                <Skeleton className="h-3 w-16" />
                                            </div>
                                        ))}
                                    </div>
                                    <div className="pt-2 border-t">
                                        <Skeleton className="h-9 w-full" />
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}