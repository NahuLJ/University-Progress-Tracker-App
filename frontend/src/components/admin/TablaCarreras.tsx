import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAdminCarreras } from '../../hooks/useAdminCarreras';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Paginador } from '../ui/Paginador';
import { FiltrosModal, type FiltrosState } from './FiltrosModal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { QueryError } from '../common/QueryError';
import { formatearDuracion } from '../../utils/formato';
import type { CarreraAdminRow } from '../../types/carrera.types';

const SORT_OPTIONS = [
    { value: 'nombre-ASC', label: 'Nombre (A-Z)' },
    { value: 'nombre-DESC', label: 'Nombre (Z-A)' },
    { value: 'duracionAnios-ASC', label: 'Duración (menor a mayor)' },
    { value: 'duracionAnios-DESC', label: 'Duración (mayor a menor)' },
];

export function TablaCarreras() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const pageParam = Number(searchParams.get('page'));
    const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
    const limitParam = Number(searchParams.get('limit'));
    const limit = [20, 50, 100].includes(limitParam) ? limitParam : 20;

    const setPage = (p: number) => {
        const next = new URLSearchParams(searchParams);
        if (p > 1) next.set('page', String(p));
        else next.delete('page');
        setSearchParams(next, { replace: true });
    };

    const setLimit = (l: number) => {
        const next = new URLSearchParams(searchParams);
        if (l !== 20) next.set('limit', String(l));
        else next.delete('limit');
        next.delete('page');
        setSearchParams(next, { replace: true });
    };

    const [filters, setFilters] = useState<FiltrosState>({
        sortBy: 'nombre',
        sortOrder: 'ASC',
        incluirInactivos: false,
    });
    const [filtrosOpen, setFiltrosOpen] = useState(false);
    const [eliminarConfirm, setEliminarConfirm] = useState<CarreraAdminRow | null>(null);

    useEffect(() => {
        if (search === debouncedSearch) return;
        const t = setTimeout(() => {
            setDebouncedSearch(search);
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete('page');
                    return next;
                },
                { replace: true },
            );
        }, 300);
        return () => clearTimeout(t);
    }, [search, debouncedSearch, setSearchParams]);

    const { listarCarreras, eliminarCarrera, restaurarCarrera } = useAdminCarreras(
        { ...filters, search: debouncedSearch || undefined },
        page,
        limit,
    );

    const { data, isLoading, isError, error, refetch } = listarCarreras;

    const handlePageChange = (p: number) => setPage(p);
    const handleLimitChange = (l: number) => setLimit(l);

    const handleEliminar = () => {
        if (!eliminarConfirm) return;
        eliminarCarrera.mutate(eliminarConfirm.carreraId, {
            onSuccess: () => setEliminarConfirm(null),
        });
    };

    return (
        <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                    <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                    <input
                        type="search"
                        aria-label="Buscar carreras por nombre"
                        name="buscar-carreras"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="Buscar carreras por nombre…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="input pl-10"
                    />
                </div>
                <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => setFiltrosOpen(true)}>
                    <Icon name="filter" className="w-4 h-4 mr-1" /> Filtrar
                </Button>
            </div>

            {isLoading && <LoadingSpinner />}
            {isError && <QueryError error={error} onRetry={() => refetch()} />}

            {data && (
                <div className="space-y-2">
                    {data.data.map((carrera: CarreraAdminRow) => (
                        <div
                            key={carrera.carreraId}
                            className="flex flex-col gap-3 rounded-md border border-hairline bg-bg-surface-secondary/30 px-4 py-3 transition-colors hover:bg-bg-surface-secondary/60 sm:flex-row sm:items-center sm:gap-4 sm:px-4 sm:py-4"
                        >
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-text-default truncate">{carrera.nombre}</p>
                                <p className="text-xs text-text-muted truncate mt-0.5">{carrera.descripcion ?? '-'}</p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:gap-3">
                                <Badge variant="default" size="sm">
                                    {formatearDuracion(carrera.duracionAnios)} años
                                </Badge>
                                <Badge variant="info" size="sm">{carrera.totalMaterias ?? 0} materias</Badge>
                                {filters.incluirInactivos && (
                                    <Badge variant={carrera.activo ? 'success' : 'danger'} size="sm">
                                        {carrera.activo ? 'Activa' : 'Inactiva'}
                                    </Badge>
                                )}
                            </div>

                            <div className="flex min-h-11 items-center justify-end gap-1 border-t border-hairline pt-2 sm:min-h-0 sm:shrink-0 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                                <Link
                                    to={`/carreras/${carrera.carreraId}`}
                                    title="Ver detalle"
                                    aria-label={`Ver detalle de ${carrera.nombre}`}
                                    className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-text-default hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                >
                                    <Icon name="ver" className="w-4 h-4" />
                                </Link>
                                <Link
                                    to={`/admin/carreras/${carrera.carreraId}/editar`}
                                    title="Editar"
                                    aria-label={`Editar ${carrera.nombre}`}
                                    className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-accent-text hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                >
                                    <Icon name="edit" className="w-4 h-4" />
                                </Link>
                                {carrera.activo ? (
                                    <button
                                        type="button"
                                        title="Eliminar"
                                        aria-label={`Eliminar ${carrera.nombre}`}
                                        onClick={() => setEliminarConfirm(carrera)}
                                        className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-status-danger hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                    >
                                        <Icon name="delete" className="w-4 h-4" />
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        title="Restaurar"
                                        aria-label={`Restaurar ${carrera.nombre}`}
                                        onClick={() => restaurarCarrera.mutate(carrera.carreraId)}
                                        className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-accent-text hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                    >
                                        <Icon name="restore" className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                    {data.data.length === 0 && (
                        <div className="py-8 text-center text-text-muted">
                            No se encontraron carreras
                        </div>
                    )}
                </div>
            )}

            {data && (
                <Paginador
                    page={data.page}
                    limit={data.limit}
                    total={data.total}
                    totalPages={data.totalPages}
                    onPageChange={handlePageChange}
                    onLimitChange={handleLimitChange}
                />
            )}

            <FiltrosModal
                isOpen={filtrosOpen}
                onClose={() => setFiltrosOpen(false)}
                onApply={(f) => {
                    setFilters(f);
                    setPage(1);
                }}
                sortOptions={SORT_OPTIONS}
                defaultValues={filters}
            />

            <Modal
                isOpen={!!eliminarConfirm}
                onClose={() => setEliminarConfirm(null)}
                title="Desactivar carrera"
                size="md"
            >
                {eliminarConfirm && (
                    <div className="space-y-4">
                        <p className="text-sm text-text-subtle">
                            Estás por desactivar la carrera <strong className="text-text-default">{eliminarConfirm.nombre}</strong>.
                        </p>
                        <div className="bg-status-warning/10 border border-status-warning/30 rounded-md p-3">
                            <p className="text-sm text-status-warning font-medium">Información importante</p>
                            <ul className="mt-2 text-sm text-text-subtle list-disc list-inside space-y-1">
                                <li>Los usuarios inscriptos no podrán acceder a esta carrera (desaparece de dashboard, progreso, planificaciones y trayectorias)</li>
                                <li>Todos los datos de progreso, planificaciones y trayectorias se conservan en la base de datos</li>
                                <li>Si se restaura la carrera, los usuarios recuperarán el acceso completo a sus datos</li>
                            </ul>
                        </div>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="ghost" onClick={() => setEliminarConfirm(null)}>Cancelar</Button>
                            <Button variant="danger" onClick={handleEliminar} loading={eliminarCarrera.isPending}>
                                Desactivar carrera
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
